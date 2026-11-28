package router

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestRadixRouterStaticParamAndWildcard(t *testing.T) {
	rt := NewRadixRouter()

	rt.Handle(http.MethodGet, "/", func(w http.ResponseWriter, _ *http.Request, _ *Params) {
		_, _ = w.Write([]byte("root"))
	})
	rt.Handle(http.MethodGet, "/l/{slug}", func(w http.ResponseWriter, _ *http.Request, p *Params) {
		_, _ = w.Write([]byte("slug:" + p.Get("slug")))
	})
	rt.Handle(http.MethodGet, "/assets/{file...}", func(w http.ResponseWriter, _ *http.Request, p *Params) {
		_, _ = w.Write([]byte("asset:" + p.Get("file")))
	})

	tests := []struct {
		path string
		code int
		body string
	}{
		{"/", http.StatusOK, "root"},
		{"/l/architecture", http.StatusOK, "slug:architecture"},
		{"/assets/images/hero.jpg", http.StatusOK, "asset:images/hero.jpg"},
		{"/missing", http.StatusNotFound, "404 page not found\n"},
	}

	for _, tc := range tests {
		req := httptest.NewRequest(http.MethodGet, tc.path, nil)
		rec := httptest.NewRecorder()
		rt.ServeHTTP(rec, req)
		if rec.Code != tc.code || rec.Body.String() != tc.body {
			t.Fatalf("path %s: got (%d, %q), want (%d, %q)", tc.path, rec.Code, rec.Body.String(), tc.code, tc.body)
		}
	}
}
