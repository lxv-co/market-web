package cache

import (
	"context"
	"fmt"
	"sync"
	"testing"
)

func TestLRFUCacheEvictionAndConcurrency(t *testing.T) {
	ctx := context.Background()
	c := NewLRFUCache(64, 0.25)

	if err := c.SetContext(ctx, "hot", []byte("alpha")); err != nil {
		t.Fatal(err)
	}
	for range 5 {
		v, ok := c.GetContext(ctx, "hot")
		if !ok || string(v) != "alpha" {
			t.Fatal("expected hot hit")
		}
	}

	var wg sync.WaitGroup
	for g := range 8 {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			for i := range 50 {
				k := fmt.Sprintf("k-%d-%d", id, i)
				_ = c.SetContext(ctx, k, []byte("val"))
				_, _ = c.GetContext(ctx, k)
			}
		}(g)
	}
	wg.Wait()

	stats := c.Stats()
	if stats.Hits == 0 {
		t.Fatal("expected non-zero cache hits")
	}
}

func TestLRFUCacheRespectsCanceledContext(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()

	c := NewLRFUCache(64, 0.25)
	if err := c.SetContext(ctx, "k", []byte("v")); err == nil {
		t.Fatal("expected error for canceled context")
	}
	if _, ok := c.GetContext(ctx, "k"); ok {
		t.Fatal("expected miss for canceled context")
	}
}
