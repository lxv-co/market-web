package httpedge

import (
	"compress/gzip"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/sovereign-edge/landing-engine/internal/cache"
	"github.com/sovereign-edge/landing-engine/internal/seo"
	"github.com/sovereign-edge/landing-engine/internal/slab"
)

func TestRouterSecurityHeadersCompressionAndLRFU(t *testing.T) {
	rawHTML := []byte(`<!doctype html><html><head><!--GO:HEAD_META--></head><body><!--nghm--><app-root ngh="0"><!----></app-root><script id="ng-state" type="application/json" nonce="<!--GO:CSP_NONCE-->">{"meta":<!--GO:STATE_INJECT-->}</script></body></html>`)
	s, err := slab.PartitionSlab(rawHTML, nil)
	if err != nil {
		t.Fatal(err)
	}

	canonical, err := seo.NewCanonicalEngine("https://localhost:8443", nil, []byte("test-hmac-key-0123456789abcdef"))
	if err != nil {
		t.Fatal(err)
	}

	sitemap, err := seo.NewSitemapStore("https://localhost:8443", []seo.SitemapEntry{
		{Loc: "https://localhost:8443/", Priority: "1.0"},
	})
	if err != nil {
		t.Fatal(err)
	}

	lrfu := cache.NewLRFUCache(64, 0.25)

	handler := NewRouter(EdgeConfig{
		Slabs: map[string]*slab.TemplateSlab{"/": s},
		RouteMeta: map[string]seo.RouteMeta{
			"/l/architecture": {Title: "Arch", Description: "Desc", SchemaType: "SoftwareApplication"},
		},
		Assets: map[string]*StaticAsset{
			"/assets/app.js": {
				ContentType: "application/javascript; charset=utf-8",
				ETag:        `"abc123"`,
				DictHash:    "abc123",
				Raw:         &slab.MappedFile{Data: []byte("console.log('raw');")},
				Brotli:      &slab.MappedFile{Data: []byte("br-payload")},
				Gzip:        &slab.MappedFile{Data: []byte("gz-payload")},
			},
		},
		Cache:     lrfu,
		Canonical: canonical,
		Sitemap:   sitemap,
		AllowedSlug: map[string]struct{}{
			"architecture": {},
		},
		AllowedLegal: map[string]struct{}{
			"privacy": {},
		},
	})

	req := httptest.NewRequest(http.MethodGet, "/l/architecture?utm_source=test", nil)
	req.Host = "localhost:8443"
	req.Header.Set("Accept-Encoding", "gzip")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	if rec.Header().Get("Content-Encoding") != "gzip" {
		t.Fatal("expected gzip response encoding")
	}
	if !strings.Contains(rec.Header().Get("Content-Security-Policy"), "require-trusted-types-for 'script'") {
		t.Fatal("expected Trusted Types CSP directive")
	}
	if rec.Header().Get("Permissions-Policy") == "" {
		t.Fatal("expected Permissions-Policy header")
	}
	if rec.Header().Get("Cross-Origin-Opener-Policy") != "same-origin" {
		t.Fatal("expected COOP same-origin header")
	}

	gzr, err := gzip.NewReader(rec.Body)
	if err != nil {
		t.Fatal(err)
	}
	bodyBytes, _ := io.ReadAll(gzr)
	_ = gzr.Close()
	if !strings.Contains(string(bodyBytes), `<link rel="canonical" href="https://localhost:8443/l/architecture" />`) {
		t.Fatalf("missing normalized canonical link in spliced HTML: %s", string(bodyBytes))
	}
	if !strings.Contains(string(bodyBytes), "partialResumeBin") {
		t.Fatal("expected Partial Resume binary payload in ng-state")
	}

	// Verify /legal/{slug}, /sitemap, /sitemap.txt, and 404 X-Robots-Tag
	legalReq := httptest.NewRequest(http.MethodGet, "/legal/privacy", nil)
	legalReq.Host = "localhost:8443"
	legalRec := httptest.NewRecorder()
	handler.ServeHTTP(legalRec, legalReq)
	if legalRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for /legal/privacy, got %d", legalRec.Code)
	}

	txtReq := httptest.NewRequest(http.MethodGet, "/sitemap.txt", nil)
	txtRec := httptest.NewRecorder()
	handler.ServeHTTP(txtRec, txtReq)
	if txtRec.Code != http.StatusOK || !strings.Contains(txtRec.Body.String(), "https://localhost:8443/") {
		t.Fatalf("expected 200 and URL in /sitemap.txt, got %d", txtRec.Code)
	}

	notFoundReq := httptest.NewRequest(http.MethodGet, "/missing-page", nil)
	notFoundRec := httptest.NewRecorder()
	handler.ServeHTTP(notFoundRec, notFoundReq)
	if notFoundRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown route, got %d", notFoundRec.Code)
	}
	if notFoundRec.Header().Get("X-Robots-Tag") != "noindex, nofollow" {
		t.Fatalf("expected X-Robots-Tag noindex, nofollow on 404, got %q", notFoundRec.Header().Get("X-Robots-Tag"))
	}

	brReq := httptest.NewRequest(http.MethodGet, "/assets/app.js", nil)
	brReq.Header.Set("Accept-Encoding", "gzip, deflate, br")
	brRec := httptest.NewRecorder()
	handler.ServeHTTP(brRec, brReq)
	if brRec.Header().Get("Content-Encoding") != "br" || brRec.Body.String() != "br-payload" {
		t.Fatalf("expected pre-compressed Brotli asset, got enc=%q body=%q", brRec.Header().Get("Content-Encoding"), brRec.Body.String())
	}

	// Second request hits LRFU cache
	brRec2 := httptest.NewRecorder()
	handler.ServeHTTP(brRec2, brReq)
	if lrfu.Stats().Hits == 0 {
		t.Fatal("expected LRFU cache hit on repeated asset request")
	}
}

func TestRecoverMiddlewarePreventsCrash(t *testing.T) {
	panicHandler := RecoverMiddleware(nil, http.HandlerFunc(func(_ http.ResponseWriter, _ *http.Request) {
		panic("simulated handler panic")
	}))

	req := httptest.NewRequest(http.MethodGet, "/", nil)
	rec := httptest.NewRecorder()
	panicHandler.ServeHTTP(rec, req)

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 on recovered panic, got %d", rec.Code)
	}
}
