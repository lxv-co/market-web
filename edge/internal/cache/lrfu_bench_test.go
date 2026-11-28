package cache

import (
	"context"
	"testing"
)

func BenchmarkLRFUCacheGet(b *testing.B) {
	ctx := context.Background()
	c := NewLRFUCache(256, 0.25)
	_ = c.SetContext(ctx, "/assets/hero.jpg:br", []byte("brotli-payload"))

	b.ReportAllocs()
	for i := 0; i < b.N; i++ {
		v, ok := c.GetContext(ctx, "/assets/hero.jpg:br")
		if !ok || len(v) == 0 {
			b.Fatal("expected cache hit")
		}
	}
}
