package main

import (
	"cmp"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"encoding/hex"
	"log/slog"
	"mime"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"

	"github.com/sovereign-edge/landing-engine/internal/cache"
	"github.com/sovereign-edge/landing-engine/internal/httpedge"
	"github.com/sovereign-edge/landing-engine/internal/pipeline"
	"github.com/sovereign-edge/landing-engine/internal/seo"
	"github.com/sovereign-edge/landing-engine/internal/slab"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	distDir := cmp.Or(strings.TrimSpace(os.Getenv("EDGE_DIST_DIR")), "./dist/edge")
	addr := cmp.Or(strings.TrimSpace(os.Getenv("EDGE_ADDR")), ":8443")
	primaryOrigin := cmp.Or(strings.TrimSpace(os.Getenv("EDGE_ORIGIN")), "https://localhost:8443")
	allowedHosts := strings.Split(
		cmp.Or(strings.TrimSpace(os.Getenv("EDGE_ALLOWED_HOSTS")), "localhost:8443,127.0.0.1:8443,localhost,127.0.0.1"),
		",",
	)

	var hmacKey [32]byte
	if envKey := os.Getenv("CANONICAL_HMAC_KEY"); len(envKey) >= 16 {
		hmacKey = sha256.Sum256([]byte(envKey))
	} else if _, err := rand.Read(hmacKey[:]); err != nil {
		logger.Error("entropy failure", slog.Any("error", err))
		os.Exit(1)
	}

	canonical, err := seo.NewCanonicalEngine(primaryOrigin, allowedHosts, hmacKey[:])
	if err != nil {
		logger.Error("canonical engine init failed", slog.Any("error", err))
		os.Exit(1)
	}

	slabs, err := loadSlabs(filepath.Join(distDir, "slabs"))
	if err != nil {
		logger.Error("slab load failed", slog.Any("error", err))
		os.Exit(1)
	}
	defer func() {
		for _, s := range slabs {
			_ = s.Close()
		}
	}()

	bootCtx, bootCancel := context.WithTimeout(context.Background(), 15*time.Second)
	lrfuCache := cache.NewLRFUCache(512, 0.25)
	assets, err := loadAssetsParallel(bootCtx, filepath.Join(distDir, "assets"), lrfuCache)
	bootCancel()
	if err != nil {
		logger.Error("parallel asset load failed", slog.Any("error", err))
		os.Exit(1)
	}
	defer func() {
		for _, a := range assets {
			_ = a.Raw.Close()
			if a.Brotli != nil {
				_ = a.Brotli.Close()
			}
			if a.Gzip != nil {
				_ = a.Gzip.Close()
			}
		}
	}()

	routeMeta := map[string]seo.RouteMeta{
		"/": {
			Path:        "/",
			Title:       "Sovereign AI & Autonomous Platform",
			Description: "Zero-abstraction Zoneless Angular and Go 1.22+ edge SSR landing engine.",
			SchemaType:  "SoftwareApplication",
		},
		"/l/architecture": {
			Path:        "/l/architecture",
			Title:       "Architecture | Sovereign AI Platform",
			Description: "Memory-mapped Brotli delivery, HTTP/2 103 Early Hints, and incremental hydration.",
			SchemaType:  "SoftwareApplication",
		},
		"/l/benchmarks": {
			Path:        "/l/benchmarks",
			Title:       "Benchmarks | Sovereign AI Platform",
			Description: "Verified Core Web Vitals architecture targeting zero CLS and minimal TBT.",
			SchemaType:  "Organization",
		},
		"/l/lead-studio": {
			Path:        "/l/lead-studio",
			Title:       "Lead Studio | Sovereign AI Platform",
			Description: "Deterministic local Ollama and server-proxied cloud lead qualification.",
			SchemaType:  "SoftwareApplication",
		},
	}

	today := time.Now().UTC().Format("2006-01-02")
	sitemapEntries := []seo.SitemapEntry{
		{Loc: primaryOrigin + "/", LastMod: today, ChangeFreq: "weekly", Priority: "1.0"},
		{Loc: primaryOrigin + "/l/architecture", LastMod: today, ChangeFreq: "weekly", Priority: "0.9"},
		{Loc: primaryOrigin + "/l/benchmarks", LastMod: today, ChangeFreq: "weekly", Priority: "0.8"},
		{Loc: primaryOrigin + "/l/lead-studio", LastMod: today, ChangeFreq: "weekly", Priority: "0.9"},
	}

	sitemapStore, err := seo.NewSitemapStore(primaryOrigin, sitemapEntries)
	if err != nil {
		logger.Error("sitemap init failed", slog.Any("error", err))
		os.Exit(1)
	}

	handler := httpedge.NewRouter(httpedge.EdgeConfig{
		Slabs:     slabs,
		RouteMeta: routeMeta,
		Assets:    assets,
		Cache:     lrfuCache,
		Canonical: canonical,
		Sitemap:   sitemapStore,
		EarlyHints: []string{
			"</assets/hero.jpg>; rel=preload; as=image; fetchpriority=high",
			"</assets/main.js>; rel=modulepreload",
		},
		AllowedSlug: map[string]struct{}{
			"architecture": {},
			"benchmarks":   {},
			"lead-studio":  {},
		},
		Logger: logger,
	})

	srv := &http.Server{
		Addr:              addr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
		TLSConfig: &tls.Config{
			MinVersion: tls.VersionTLS13,
		},
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	certFile := os.Getenv("TLS_CERT_FILE")
	keyFile := os.Getenv("TLS_KEY_FILE")

	go func() {
		logger.Info("Go 1.22+ edge server listening", slog.String("addr", addr))
		var serveErr error
		if certFile != "" && keyFile != "" {
			serveErr = srv.ListenAndServeTLS(certFile, keyFile)
		} else {
			serveErr = srv.ListenAndServe()
		}
		if serveErr != nil && serveErr != http.ErrServerClosed {
			logger.Error("server exited unexpectedly", slog.Any("error", serveErr))
			os.Exit(1)
		}
	}()

	<-ctx.Done()
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
}

func loadSlabs(dir string) (map[string]*slab.TemplateSlab, error) {
	result := make(map[string]*slab.TemplateSlab)
	indexPath := filepath.Join(dir, "index.html")
	mapped, err := slab.MapFile(indexPath)
	if err != nil {
		return nil, err
	}
	s, err := slab.PartitionSlab(mapped.Data, mapped)
	if err != nil {
		_ = mapped.Close()
		return nil, err
	}
	result["/"] = s
	return result, nil
}

type loadedAssetItem struct {
	urlPath string
	asset   *httpedge.StaticAsset
}

func loadAssetsParallel(ctx context.Context, dir string, lrfu *cache.LRFUCache) (map[string]*httpedge.StaticAsset, error) {
	assets := make(map[string]*httpedge.StaticAsset)
	if _, err := os.Stat(dir); os.IsNotExist(err) {
		return assets, nil
	}

	var paths []string
	err := filepath.WalkDir(dir, func(p string, d os.DirEntry, walkErr error) error {
		if walkErr != nil || d.IsDir() {
			return walkErr
		}
		if strings.HasSuffix(p, ".br") || strings.HasSuffix(p, ".gz") {
			return nil
		}
		paths = append(paths, p)
		return nil
	})
	if err != nil {
		return nil, err
	}

	items, err := pipeline.ProcessFanOutFanIn(ctx, paths, 0, func(c context.Context, p string) (loadedAssetItem, error) {
		rel, err := filepath.Rel(dir, p)
		if err != nil {
			return loadedAssetItem{}, err
		}
		urlPath := "/assets/" + filepath.ToSlash(rel)

		rawMap, err := slab.MapFile(p)
		if err != nil {
			return loadedAssetItem{}, err
		}
		var brMap, gzMap *slab.MappedFile
		if _, err := os.Stat(p + ".br"); err == nil {
			brMap, _ = slab.MapFile(p + ".br")
		}
		if _, err := os.Stat(p + ".gz"); err == nil {
			gzMap, _ = slab.MapFile(p + ".gz")
		}

		sum := sha256.Sum256(rawMap.Data)
		dictHash := hex.EncodeToString(sum[:8])
		ct := mime.TypeByExtension(filepath.Ext(p))
		if ct == "" {
			ct = "application/octet-stream"
		}

		if brMap != nil && len(brMap.Data) > 0 && lrfu != nil {
			_ = lrfu.SetContext(c, urlPath+":br", brMap.Data)
		}

		return loadedAssetItem{
			urlPath: urlPath,
			asset: &httpedge.StaticAsset{
				ContentType: ct,
				ETag:        `"` + dictHash + `"`,
				DictHash:    dictHash,
				Raw:         rawMap,
				Brotli:      brMap,
				Gzip:        gzMap,
			},
		}, nil
	})
	if err != nil {
		return nil, err
	}

	for _, item := range items {
		assets[item.urlPath] = item.asset
	}
	return assets, nil
}
