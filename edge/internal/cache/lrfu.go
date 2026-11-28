package cache

import (
	"context"
	"hash/fnv"
	"math"
	"sync"
	"sync/atomic"
)

const defaultShards = 64

// Entry holds cached immutable payload bytes along with LRFU combined recency-frequency weight.
type Entry struct {
	Key        string
	Data       []byte
	LastAccess uint64
	CRF        float64
}

type shard struct {
	mu      sync.RWMutex
	items   map[string]*Entry
	maxSize int
}

// LRFUCache is a sharded Least Recently Frequently Used in-memory cache
// minimizing lock contention under high concurrency with atomic telemetry counters.
type LRFUCache struct {
	shards [defaultShards]shard
	lambda float64
	clock  atomic.Uint64
	hits   atomic.Uint64
	misses atomic.Uint64
}

// Stats exposes lock-free hit/miss counters.
type Stats struct {
	Hits   uint64
	Misses uint64
}

// NewLRFUCache creates a 64-shard LRFU cache with totalCapacity distributed across shards.
// lambda controls the recency vs frequency decay balance (0.0 = LFU, 1.0 = LRU, 0.25 = balanced).
func NewLRFUCache(totalCapacity int, lambda float64) *LRFUCache {
	if totalCapacity < defaultShards {
		totalCapacity = defaultShards
	}
	if lambda < 0 || lambda > 1 {
		lambda = 0.25
	}

	perShard := max(1, totalCapacity/defaultShards)
	c := &LRFUCache{lambda: lambda}
	for i := range defaultShards {
		c.shards[i].items = make(map[string]*Entry, perShard)
		c.shards[i].maxSize = perShard
	}
	return c
}

func shardIndex(key string) uint32 {
	h := fnv.New32a()
	_, _ = h.Write([]byte(key))
	return h.Sum32() & (defaultShards - 1)
}

// GetContext retrieves a cached slice respecting context cancellation before lock acquisition.
// Callers must treat returned []byte as read-only immutable data.
func (c *LRFUCache) GetContext(ctx context.Context, key string) ([]byte, bool) {
	if ctx.Err() != nil {
		return nil, false
	}

	s := &c.shards[shardIndex(key)]
	s.mu.RLock()
	entry, ok := s.items[key]
	s.mu.RUnlock()

	if !ok {
		c.misses.Add(1)
		return nil, false
	}

	now := c.clock.Add(1)
	s.mu.Lock()
	if cur, exists := s.items[key]; exists {
		delta := float64(now - cur.LastAccess)
		cur.CRF = 1.0 + cur.CRF*math.Exp2(-c.lambda*delta)
		cur.LastAccess = now
		data := cur.Data
		s.mu.Unlock()
		c.hits.Add(1)
		return data, true
	}
	s.mu.Unlock()
	c.misses.Add(1)
	return nil, false
}

// SetContext stores an immutable copy of data inside the shard, evicting the lowest CRF entry when full.
func (c *LRFUCache) SetContext(ctx context.Context, key string, data []byte) error {
	if err := ctx.Err(); err != nil {
		return err
	}

	// Defensive copy so caller slice mutations cannot corrupt cached data.
	copied := make([]byte, len(data))
	copy(copied, data)

	now := c.clock.Add(1)
	s := &c.shards[shardIndex(key)]

	s.mu.Lock()
	defer s.mu.Unlock()

	if existing, ok := s.items[key]; ok {
		delta := float64(now - existing.LastAccess)
		existing.CRF = 1.0 + existing.CRF*math.Exp2(-c.lambda*delta)
		existing.LastAccess = now
		existing.Data = copied
		return nil
	}

	if len(s.items) >= s.maxSize {
		c.evictLowestCRF(s, now)
	}

	s.items[key] = &Entry{
		Key:        key,
		Data:       copied,
		LastAccess: now,
		CRF:        1.0,
	}
	return nil
}

func (c *LRFUCache) evictLowestCRF(s *shard, now uint64) {
	var victimKey string
	lowestScore := math.MaxFloat64

	for k, e := range s.items {
		delta := float64(now - e.LastAccess)
		decayed := e.CRF * math.Exp2(-c.lambda*delta)
		if decayed < lowestScore {
			lowestScore = decayed
			victimKey = k
		}
	}

	if victimKey != "" {
		delete(s.items, victimKey)
	}
}

// Stats returns lock-free atomic hit and miss counts.
func (c *LRFUCache) Stats() Stats {
	return Stats{
		Hits:   c.hits.Load(),
		Misses: c.misses.Load(),
	}
}
