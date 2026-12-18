import "server-only";

/**
 * In-memory sliding-window rate limiter.
 *
 * NOTE: Serverless deployments may run multiple instances, so this provides
 * per-instance protection only. Pair it with server-side idempotency checks
 * (e.g. single-use approval tokens) so the same action cannot be repeated
 * across instances. For stronger cross-instance limits, put a shared store
 * (e.g. Upstash Redis) behind `rateLimit()`.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, retryAfterSeconds: 0, remaining: limit - 1 };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
      remaining: 0,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: limit - existing.count,
  };
}

export function clearRateLimit(key: string): void {
  store.delete(key);
}
