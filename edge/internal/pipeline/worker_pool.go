package pipeline

import (
	"context"
	"errors"
	"runtime"
	"sync"
)

// TaskResult captures the output or error of a single parallel worker item.
type TaskResult[R any] struct {
	Index int
	Value R
	Err   error
}

// ProcessFanOutFanIn executes fn across items using a bounded worker pool,
// propagating context cancellation cleanly and collecting results via a fan-in channel.
func ProcessFanOutFanIn[T any, R any](
	ctx context.Context,
	items []T,
	workers int,
	fn func(context.Context, T) (R, error),
) ([]R, error) {
	if len(items) == 0 {
		return nil, nil
	}
	if workers <= 0 {
		workers = runtime.NumCPU()
	}
	workers = min(workers, len(items))

	type job struct {
		index int
		item  T
	}

	jobs := make(chan job)
	results := make(chan TaskResult[R], len(items))

	var wg sync.WaitGroup
	wg.Add(workers)

	// Fan-out bounded workers; every worker exits when jobs closes or ctx cancels.
	for range workers {
		go func() {
			defer wg.Done()
			for {
				select {
				case <-ctx.Done():
					return
				case j, ok := <-jobs:
					if !ok {
						return
					}
					val, err := fn(ctx, j.item)
					select {
					case <-ctx.Done():
						return
					case results <- TaskResult[R]{Index: j.index, Value: val, Err: err}:
					}
				}
			}
		}()
	}

	// Producer goroutine owns and closes the jobs channel.
	go func() {
		defer close(jobs)
		for i, item := range items {
			select {
			case <-ctx.Done():
				return
			case jobs <- job{index: i, item: item}:
			}
		}
	}()

	// Closer goroutine waits for all workers before closing the fan-in results channel.
	go func() {
		wg.Wait()
		close(results)
	}()

	out := make([]R, len(items))
	var errs []error
	received := 0

	for res := range results {
		received++
		if res.Err != nil {
			errs = append(errs, res.Err)
			continue
		}
		out[res.Index] = res.Value
	}

	if ctxErr := ctx.Err(); ctxErr != nil && received < len(items) {
		errs = append(errs, ctxErr)
	}

	if len(errs) > 0 {
		return nil, errors.Join(errs...)
	}
	return out, nil
}
