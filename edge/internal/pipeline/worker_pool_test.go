package pipeline

import (
	"context"
	"errors"
	"testing"
)

func TestProcessFanOutFanInOrderingAndCancellation(t *testing.T) {
	ctx := context.Background()
	in := []int{1, 2, 3, 4, 5}
	out, err := ProcessFanOutFanIn(ctx, in, 3, func(_ context.Context, v int) (int, error) {
		return v * 2, nil
	})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	for i, v := range out {
		if v != in[i]*2 {
			t.Fatalf("index %d: got %d, want %d", i, v, in[i]*2)
		}
	}

	cancelCtx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, err := ProcessFanOutFanIn(cancelCtx, in, 2, func(c context.Context, v int) (int, error) {
		return v, c.Err()
	}); !errors.Is(err, context.Canceled) {
		t.Fatalf("expected context.Canceled, got %v", err)
	}
}
