package router

import (
	"net/http"
	"testing"
)

func BenchmarkRadixMatchStatic(b *testing.B) {
	rt := NewRadixRouter()
	rt.Handle(http.MethodGet, "/", func(_ http.ResponseWriter, _ *http.Request, _ *Params) {})
	rt.Handle(http.MethodGet, "/l/{slug}", func(_ http.ResponseWriter, _ *http.Request, _ *Params) {})

	b.ReportAllocs()
	var params Params
	for i := 0; i < b.N; i++ {
		h := rt.Match(http.MethodGet, "/", &params)
		if h == nil {
			b.Fatal("expected match")
		}
	}
}

func BenchmarkRadixMatchParam(b *testing.B) {
	rt := NewRadixRouter()
	rt.Handle(http.MethodGet, "/l/{slug}", func(_ http.ResponseWriter, _ *http.Request, _ *Params) {})

	b.ReportAllocs()
	var params Params
	for i := 0; i < b.N; i++ {
		h := rt.Match(http.MethodGet, "/l/architecture", &params)
		if h == nil || params.Get("slug") != "architecture" {
			b.Fatal("expected param match")
		}
	}
}
