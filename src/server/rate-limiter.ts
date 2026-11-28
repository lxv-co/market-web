export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
  retryAfterSec: number;
}

interface BucketEntry {
  count: number;
  resetAtMs: number;
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, BucketEntry>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  check(key: string, nowMs = Date.now()): RateLimitResult {
    const existing = this.buckets.get(key);
    if (!existing || nowMs >= existing.resetAtMs) {
      const resetAtMs = nowMs + this.windowMs;
      this.buckets.set(key, { count: 1, resetAtMs });
      this.pruneExpired(nowMs);
      return {
        allowed: true,
        remaining: Math.max(0, this.maxRequests - 1),
        resetAtMs,
        retryAfterSec: 0,
      };
    }

    if (existing.count >= this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAtMs: existing.resetAtMs,
        retryAfterSec: Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - existing.count),
      resetAtMs: existing.resetAtMs,
      retryAfterSec: 0,
    };
  }

  private pruneExpired(nowMs: number): void {
    if (this.buckets.size < 256) return;
    for (const [k, v] of this.buckets.entries()) {
      if (nowMs >= v.resetAtMs) {
        this.buckets.delete(k);
      }
    }
  }
}
