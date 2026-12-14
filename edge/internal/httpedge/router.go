package httpedge

import (
	"bytes"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"log/slog"
	"net/http"
	"path"
	"strings"
	"time"

	"github.com/sovereign-edge/landing-engine/internal/cache"
	"github.com/sovereign-edge/landing-engine/internal/router"
	"github.com/sovereign-edge/landing-engine/internal/seo"
	"github.com/sovereign-edge/landing-engine/internal/slab"
)

// StaticAsset holds mmap-backed raw, Brotli, and gzip representations of an immutable asset.
type StaticAsset struct {
	ContentType string
	ETag        string
	DictHash    string
	Raw         *slab.MappedFile
	Brotli      *slab.MappedFile
	Gzip        *slab.MappedFile
}

// EdgeConfig wires pre-rendered slabs, static assets, LRFU cache, SEO engines, and early hints.
type EdgeConfig struct {
	Slabs        map[string]*slab.TemplateSlab
	RouteMeta    map[string]seo.RouteMeta
	Assets       map[string]*StaticAsset
	Cache        *cache.LRFUCache
	Canonical    *seo.CanonicalEngine
	Sitemap      *seo.SitemapStore
	EarlyHints   []string
	AllowedSlug  map[string]struct{}
	AllowedLegal map[string]struct{}
	Logger       *slog.Logger
}

func serveNotFound(w http.ResponseWriter, r *http.Request) {
	ApplySecurityHeaders(w.Header(), "", false)
	w.Header().Set("X-Robots-Tag", "noindex, nofollow")
	w.Header().Set("Cache-Control", "no-store")
	http.NotFound(w, r)
}

// NewRouter builds a lock-free RadixRouter wrapped with deadline propagation and panic recovery.
func NewRouter(cfg EdgeConfig) http.Handler {
	rt := router.NewRadixRouter()
	rt.SetNotFound(serveNotFound)

	rt.Handle(http.MethodGet, "/", func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
		serveLandingRoute(w, r, cfg, "/")
	})

	for _, pillarPath := range []string{"/platform", "/pricing", "/compute", "/power", "/defense", "/materials"} {
		p := pillarPath
		rt.Handle(http.MethodGet, p, func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
			serveLandingRoute(w, r, cfg, p)
		})
	}

	rt.Handle(http.MethodGet, "/l/{slug}", func(w http.ResponseWriter, r *http.Request, params *router.Params) {
		slug := params.Get("slug")
		if _, ok := cfg.AllowedSlug[slug]; !ok {
			serveNotFound(w, r)
			return
		}
		serveLandingRoute(w, r, cfg, "/l/"+slug)
	})

	rt.Handle(http.MethodGet, "/legal/{slug}", func(w http.ResponseWriter, r *http.Request, params *router.Params) {
		slug := params.Get("slug")
		if _, ok := cfg.AllowedLegal[slug]; !ok {
			serveNotFound(w, r)
			return
		}
		serveLandingRoute(w, r, cfg, "/legal/"+slug)
	})

	rt.Handle(http.MethodGet, "/sitemap", func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
		serveLandingRoute(w, r, cfg, "/sitemap")
	})

	rt.Handle(http.MethodGet, "/sitemap.xml", func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
		snap := cfg.Sitemap.Snapshot()
		ApplySecurityHeaders(w.Header(), "", false)
		w.Header().Set("Content-Type", "application/xml; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=300")
		w.Header().Add("Vary", "Accept-Encoding")

		if NegotiateEncoding(r.Header.Get("Accept-Encoding"), false, len(snap.GzipXML) > 0) == "gzip" {
			w.Header().Set("Content-Encoding", "gzip")
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(snap.GzipXML)
			return
		}

		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(snap.RawXML)
	})

	rt.Handle(http.MethodGet, "/sitemap.txt", func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
		snap := cfg.Sitemap.Snapshot()
		ApplySecurityHeaders(w.Header(), "", false)
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=300")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(snap.RawTXT)
	})

	rt.Handle(http.MethodGet, "/robots.txt", func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
		snap := cfg.Sitemap.Snapshot()
		ApplySecurityHeaders(w.Header(), "", false)
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=3600, must-revalidate")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(snap.Robots)
	})

	rt.Handle(http.MethodGet, "/assets/{file...}", func(w http.ResponseWriter, r *http.Request, params *router.Params) {
		cleanRel := path.Clean("/" + params.Get("file"))
		assetKey := "/assets" + cleanRel
		asset, ok := cfg.Assets[assetKey]
		if !ok {
			serveNotFound(w, r)
			return
		}

		ApplySecurityHeaders(w.Header(), "", false)
		w.Header().Set("Content-Type", asset.ContentType)
		if strings.HasSuffix(cleanRel, ".webp") || strings.HasSuffix(cleanRel, ".avif") || strings.HasSuffix(cleanRel, ".jpg") {
			w.Header().Set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800")
		} else {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		w.Header().Set("ETag", asset.ETag)
		w.Header().Add("Vary", "Accept-Encoding")
		if asset.DictHash != "" {
			w.Header().Set("Use-As-Dictionary", `match="`+assetKey+`", id="`+asset.DictHash+`"`)
		}

		if r.Header.Get("If-None-Match") == asset.ETag {
			w.WriteHeader(http.StatusNotModified)
			return
		}

		enc := NegotiateEncoding(
			r.Header.Get("Accept-Encoding"),
			asset.Brotli != nil && len(asset.Brotli.Data) > 0,
			asset.Gzip != nil && len(asset.Gzip.Data) > 0,
		)

		// Consult LRFU in-memory cache first for hot asset slices.
		cacheKey := assetKey + ":" + enc
		if cfg.Cache != nil {
			if cachedBytes, hit := cfg.Cache.GetContext(r.Context(), cacheKey); hit {
				if enc != "" {
					w.Header().Set("Content-Encoding", enc)
				}
				w.WriteHeader(http.StatusOK)
				_, _ = w.Write(cachedBytes)
				return
			}
		}

		var payload []byte
		switch enc {
		case "br":
			w.Header().Set("Content-Encoding", "br")
			payload = asset.Brotli.Data
		case "gzip":
			w.Header().Set("Content-Encoding", "gzip")
			payload = asset.Gzip.Data
		default:
			payload = asset.Raw.Data
		}

		if cfg.Cache != nil && len(payload) > 0 {
			_ = cfg.Cache.SetContext(r.Context(), cacheKey, payload)
		}

		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(payload)
	})

	rt.Handle(http.MethodGet, "/api/health", func(w http.ResponseWriter, r *http.Request, _ *router.Params) {
		ApplySecurityHeaders(w.Header(), "", false)
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		var cacheStats cache.Stats
		if cfg.Cache != nil {
			cacheStats = cfg.Cache.Stats()
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"ok":          true,
			"engine":      "go-1.22-radix-lrfu",
			"cacheHits":   cacheStats.Hits,
			"cacheMisses": cacheStats.Misses,
		})
	})

	return RecoverMiddleware(cfg.Logger, DeadlineMiddleware(10*time.Second, rt))
}

// encodePartialResumeBinary serializes route/tier/timestamp into a compact binary frame:
// [version:1][discountPct:1][unixSec:8][pathLen:2][pathBytes...]
func encodePartialResumeBinary(routePath string, discountPct uint8, ts int64) string {
	var buf bytes.Buffer
	buf.Grow(12 + len(routePath))
	buf.WriteByte(1) // protocol v1
	buf.WriteByte(discountPct)
	var tsBuf [8]byte
	binary.LittleEndian.PutUint64(tsBuf[:], uint64(ts))
	buf.Write(tsBuf[:])
	var lenBuf [2]byte
	binary.LittleEndian.PutUint16(lenBuf[:], uint16(len(routePath)))
	buf.Write(lenBuf[:])
	buf.WriteString(routePath)
	return base64.StdEncoding.EncodeToString(buf.Bytes())
}

func computeRouteETag(slabETag, canonicalURL string) string {
	sum := sha256.Sum256([]byte(slabETag + "|" + canonicalURL))
	return `W/"` + hex.EncodeToString(sum[:8]) + `"`
}

func serveLandingRoute(w http.ResponseWriter, r *http.Request, cfg EdgeConfig, routePath string) {
	if r.Context().Err() != nil {
		return
	}

	templateSlab, ok := cfg.Slabs[routePath]
	if !ok {
		templateSlab, ok = cfg.Slabs["/"]
	}
	if !ok {
		serveNotFound(w, r)
		return
	}

	canonicalURL, canonicalSig, err := cfg.Canonical.VerifyAndNormalize(
		r.Host,
		r.Header.Get("X-Forwarded-Host"),
		routePath,
		r.URL.RawQuery,
	)
	if err != nil {
		http.Error(w, "Untrusted Host header", http.StatusBadRequest)
		return
	}

	routeETag := computeRouteETag(templateSlab.ETag(), canonicalURL)
	if r.Header.Get("If-None-Match") == routeETag {
		ApplySecurityHeaders(w.Header(), "", false)
		w.Header().Set("ETag", routeETag)
		w.Header().Add("Vary", "Accept-Encoding")
		w.WriteHeader(http.StatusNotModified)
		return
	}

	nonce, err := GenerateNonce()
	if err != nil {
		http.Error(w, "Entropy source failure", http.StatusInternalServerError)
		return
	}

	if len(cfg.EarlyHints) > 0 && r.ProtoMajor >= 2 {
		for _, link := range cfg.EarlyHints {
			w.Header().Add("Link", link)
		}
		w.WriteHeader(http.StatusEarlyHints)
	}

	meta := cfg.RouteMeta[routePath]
	headMetaHTML := seo.BuildHeadMetaHTML(meta, canonicalURL, nonce)
	partialResumeBin := encodePartialResumeBinary(routePath, 20, time.Now().Unix())
	stateBytes, _ := json.Marshal(map[string]string{
		"canonicalUrl":     canonicalURL,
		"routePath":        routePath,
		"partialResumeBin": partialResumeBin,
	})

	ApplySecurityHeaders(w.Header(), nonce, true)
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=0, must-revalidate")
	w.Header().Set("ETag", routeETag)
	w.Header().Add("Link", "<"+canonicalURL+">; rel=\"canonical\"")
	w.Header().Set("X-Canonical-Sig", canonicalSig)
	w.Header().Add("Vary", "Accept-Encoding")

	payload := slab.SplicePayload{
		HeadMetaHTML: headMetaHTML,
		CSPNonce:     nonce,
		StateJSON:    string(stateBytes),
	}

	if strings.Contains(strings.ToLower(r.Header.Get("Accept-Encoding")), "gzip") {
		gzw := NewGzipResponseWriter(w)
		w.WriteHeader(http.StatusOK)
		_ = templateSlab.RenderTo(gzw, payload)
		_ = gzw.Close()
		return
	}

	w.WriteHeader(http.StatusOK)
	_ = templateSlab.RenderTo(w, payload)
}
