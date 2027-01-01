type Bucket = { count: number; resetAt: number };

// Fixed-window limiter. It lives in process memory, which is right for a single server.
// Run several instances and move this to Redis or similar.
const globalForRateLimit = globalThis as unknown as { meetRateBuckets?: Map<string, Bucket> };
const buckets = globalForRateLimit.meetRateBuckets ?? new Map<string, Bucket>();
globalForRateLimit.meetRateBuckets = buckets;

function prune(now: number) {
  if (buckets.size < 5000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    prune(now);
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
