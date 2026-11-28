package slab

import (
	"io"
	"testing"
)

func BenchmarkTemplateSlabRenderTo(b *testing.B) {
	rawHTML := []byte(`<!doctype html><html><head><!--GO:HEAD_META--></head><body><!--nghm--><app-root ngh="0"><!----><div>Ready</div></app-root><script id="ng-state" type="application/json" nonce="<!--GO:CSP_NONCE-->">{"edge":<!--GO:STATE_INJECT-->}</script></body></html>`)
	s, err := PartitionSlab(rawHTML, nil)
	if err != nil {
		b.Fatal(err)
	}

	payload := SplicePayload{
		HeadMetaHTML: `<link rel="canonical" href="https://example.com/" />`,
		CSPNonce:     "nonce-1234567890abcdef",
		StateJSON:    `{"canonicalUrl":"https://example.com/","routePath":"/"}`,
	}

	b.ReportAllocs()
	for i := 0; i < b.N; i++ {
		if err := s.RenderTo(io.Discard, payload); err != nil {
			b.Fatal(err)
		}
	}
}
