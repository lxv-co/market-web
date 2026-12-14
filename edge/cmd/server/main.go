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
			Title:       "LXV Inc. (Λ Ξ V) | Grounded Infrastructure & $0/Seat Company OS",
			Description: "Built in Alberta: $0/seat Company OS, bare-metal Canadian compute with $0/TB egress, behind-the-meter baseload pads, and -40°C hybrid cargo airframes.",
			SchemaType:  "Organization",
			Image:       "/assets/hero_sovereign_architecture_1795349681508-1376w.webp",
		},
		"/platform": {
			Path:        "/platform",
			Title:       "Company OS — $0/Seat & Sealed Compartments | LXV Inc. (Λ Ξ V)",
			Description: "Ten core tools in sealed compartments with human approval before cash moves, Lock & Fix isolation, and $0 per head.",
			SchemaType:  "WebPage",
			Image:       "/assets/bento_local_inference_1795349680667-1376w.webp",
		},
		"/pricing": {
			Path:        "/pricing",
			Title:       "Transparent Pricing & Hard Spending Caps | LXV Inc. (Λ Ξ V)",
			Description: "End per-seat SaaS rent and surprise overage bills with metered billing at wholesale cost and hard monthly caps.",
			SchemaType:  "WebPage",
			Image:       "/assets/bento_local_inference_1795349680667-1376w.webp",
		},
		"/compute": {
			Path:        "/compute",
			Title:       "Bare-Metal Canadian Compute & $0 Egress | LXV Inc. (Λ Ξ V)",
			Description: "Physical Canadian bare-metal custody under PIPEDA, Alberta PIPA, and Quebec Law 25 with zero outbound egress tolls.",
			SchemaType:  "TechArticle",
			Image:       "/assets/bento_local_inference_1795349680667-1376w.webp",
		},
		"/power": {
			Path:        "/power",
			Title:       "Behind-the-Meter Baseload Power Pads | LXV Inc. (Λ Ξ V)",
			Description: "Bypass Alberta's 27.6 GW AESO grid queue and -40°C emergency curtailment alerts with private behind-the-meter baseload pads.",
			SchemaType:  "TechArticle",
			Image:       "/assets/hero_sovereign_architecture_1795349681508-1376w.webp",
		},
		"/defense": {
			Path:        "/defense",
			Title:       "Cold-Weather Hybrid Cargo Airframe & CGP Readiness | LXV Inc. (Λ Ξ V)",
			Description: "$1.8M -40°C hybrid cargo airframe delivering an 8-for-1 fleet procurement advantage with honest flight boundaries and CGP/CPCSC readiness.",
			SchemaType:  "TechArticle",
			Image:       "/assets/enterprise_vault_studio_1795357996046-1376w.webp",
		},
		"/materials": {
			Path:        "/materials",
			Title:       "Closed-Loop Brine Extraction & Lab Assays | LXV Inc. (Λ Ξ V)",
			Description: "Western Canadian brine extraction measured in hours on <3% land footprint with deep formation reinjection.",
			SchemaType:  "TechArticle",
			Image:       "/assets/hero_sovereign_architecture_1795349681508-1376w.webp",
		},
		"/l/architecture": {
			Path:        "/l/architecture",
			Title:       "Architecture | LXV Inc. (Λ Ξ V) Compute & Edge",
			Description: "Isolated compute nodes, Brotli edge caching, and sub-50ms deterministic verification architecture.",
			SchemaType:  "TechArticle",
			Image:       "/assets/bento_local_inference_1795349680667-1376w.webp",
		},
		"/l/benchmarks": {
			Path:        "/l/benchmarks",
			Title:       "Benchmarks & Verification | LXV Inc. (Λ Ξ V)",
			Description: "Deterministic verification metrics, zero-CLS edge rendering, and energy resilience benchmarks.",
			SchemaType:  "Organization",
			Image:       "/assets/hero_sovereign_architecture_1795349681508-1376w.webp",
		},
		"/l/lead-studio": {
			Path:        "/l/lead-studio",
			Title:       "Executive Briefing & Lead Studio | LXV Inc. (Λ Ξ V)",
			Description: "Confidential NDA-protected briefing intake, Canadian custody deployment scoping, and diligence.",
			SchemaType:  "ProfessionalService",
			Image:       "/assets/enterprise_vault_studio_1795357996046-1376w.webp",
		},
		"/sitemap": {
			Path:        "/sitemap",
			Title:       "Site Index & Directory | LXV Inc. (Λ Ξ V)",
			Description: "Searchable directory of compute, power, defense, and brine infrastructure routes, governance policies, and NDA briefing channels.",
			SchemaType:  "CollectionPage",
			Image:       "/assets/hero_sovereign_architecture_1795349681508-1376w.webp",
		},
		"/legal/privacy": {
			Path:        "/legal/privacy",
			Title:       "Privacy Policy (PIPEDA & GDPR) | LXV Inc. (Λ Ξ V)",
			Description: "Canadian data residency, PIPEDA compliance, and GDPR privacy protections for LXV Inc. services.",
			SchemaType:  "WebPage",
		},
		"/legal/terms": {
			Path:        "/legal/terms",
			Title:       "Terms of Service | LXV Inc. (Λ Ξ V)",
			Description: "Enterprise service governance and acceptable-use framework for LXV Inc. deployments.",
			SchemaType:  "WebPage",
		},
		"/legal/cookies": {
			Path:        "/legal/cookies",
			Title:       "Cookie & Telemetry Disclosure | LXV Inc. (Λ Ξ V)",
			Description: "Granular consent controls and essential session cookie usage at LXV Inc.",
			SchemaType:  "WebPage",
		},
		"/legal/dpa": {
			Path:        "/legal/dpa",
			Title:       "GDPR Data Processing Agreement | LXV Inc. (Λ Ξ V)",
			Description: "Data Processing Addendum establishing sub-processor safeguards and encryption residency.",
			SchemaType:  "WebPage",
		},
		"/legal/accessibility": {
			Path:        "/legal/accessibility",
			Title:       "Accessibility Conformance | LXV Inc. (Λ Ξ V)",
			Description: "WCAG 2.2 AA accessibility standards and keyboard navigation guarantees for LXV Inc.",
			SchemaType:  "WebPage",
		},
	}

	const sitemapLastMod = "2026-12-12"
	cleanOrigin := strings.TrimRight(primaryOrigin, "/")
	buildEntry := func(routePath, changeFreq, priority string, images ...string) seo.SitemapEntry {
		loc := cleanOrigin + routePath
		return seo.SitemapEntry{
			Loc:        loc,
			LastMod:    sitemapLastMod,
			ChangeFreq: changeFreq,
			Priority:   priority,
			Alternates: []seo.SitemapAlternate{
				{HrefLang: "en-CA", Href: loc},
				{HrefLang: "de-DE", Href: loc + "?lang=de"},
				{HrefLang: "es-ES", Href: loc + "?lang=es"},
				{HrefLang: "fr-CA", Href: loc + "?lang=fr"},
				{HrefLang: "x-default", Href: loc},
			},
			Images: images,
		}
	}

	sitemapEntries := []seo.SitemapEntry{
		buildEntry(
			"/",
			"weekly",
			"1.0",
			cleanOrigin+"/assets/hero_sovereign_architecture_1795349681508-1376w.webp",
			cleanOrigin+"/assets/bento_local_inference_1795349680667-1376w.webp",
			cleanOrigin+"/assets/enterprise_vault_studio_1795357996046-1376w.webp",
		),
		buildEntry("/platform", "weekly", "0.9"),
		buildEntry("/pricing", "weekly", "0.9"),
		buildEntry("/compute", "weekly", "0.9", cleanOrigin+"/assets/bento_local_inference_1795349680667-1376w.webp"),
		buildEntry("/power", "weekly", "0.9", cleanOrigin+"/assets/hero_sovereign_architecture_1795349681508-1376w.webp"),
		buildEntry("/defense", "weekly", "0.9", cleanOrigin+"/assets/enterprise_vault_studio_1795357996046-1376w.webp"),
		buildEntry("/materials", "weekly", "0.9"),
		buildEntry("/l/architecture", "weekly", "0.8", cleanOrigin+"/assets/bento_local_inference_1795349680667-1376w.webp"),
		buildEntry("/l/benchmarks", "weekly", "0.8"),
		buildEntry("/l/lead-studio", "weekly", "0.8", cleanOrigin+"/assets/enterprise_vault_studio_1795357996046-1376w.webp"),
		buildEntry("/sitemap", "weekly", "0.6"),
		buildEntry("/legal/privacy", "monthly", "0.5"),
		buildEntry("/legal/terms", "monthly", "0.5"),
		buildEntry("/legal/cookies", "monthly", "0.4"),
		buildEntry("/legal/dpa", "monthly", "0.5"),
		buildEntry("/legal/accessibility", "monthly", "0.4"),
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
			"</assets/hero_sovereign_architecture_1795349681508-1376w.webp>; rel=preload; as=image; fetchpriority=high",
		},
		AllowedSlug: map[string]struct{}{
			"architecture": {},
			"benchmarks":   {},
			"lead-studio":  {},
		},
		AllowedLegal: map[string]struct{}{
			"privacy":       {},
			"terms":         {},
			"cookies":       {},
			"dpa":           {},
			"accessibility": {},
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
