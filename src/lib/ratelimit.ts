// Lightweight in-memory token bucket. Good enough for single-instance
// deployments and dev. For multi-region production swap for Upstash Redis.

type Bucket = { tokens: number; updatedAt: number };

const buckets = new Map<string, Bucket>();

interface RateLimitOptions {
  /** Max requests in the window */
  limit: number;
  /** Window length in milliseconds */
  windowMs: number;
}

export function rateLimit(key: string, opts: RateLimitOptions) {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { tokens: opts.limit, updatedAt: now };

  // Refill proportional to elapsed time
  const elapsed = now - bucket.updatedAt;
  const refill = (elapsed / opts.windowMs) * opts.limit;
  bucket.tokens = Math.min(opts.limit, bucket.tokens + refill);
  bucket.updatedAt = now;

  if (bucket.tokens < 1) {
    buckets.set(key, bucket);
    return {
      success: false as const,
      remaining: 0,
      retryAfterMs: Math.ceil(((1 - bucket.tokens) / opts.limit) * opts.windowMs),
    };
  }

  bucket.tokens -= 1;
  buckets.set(key, bucket);
  return {
    success: true as const,
    remaining: Math.floor(bucket.tokens),
    retryAfterMs: 0,
  };
}
