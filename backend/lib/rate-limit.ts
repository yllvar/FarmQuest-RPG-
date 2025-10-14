/**
 * Simple In-Memory Rate Limiting
 * DO NOT over-engineer: Use environment-based limits, upgrade to Redis in production
 *
 * For production, use:
 * - Upstash Rate Limit: https://github.com/upstash/ratelimit
 * - Vercel Edge Config
 * - Redis
 */

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// In-memory store (per instance)
const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Simple rate limiter
 * @param identifier - Unique identifier (IP, wallet address, etc.)
 * @param config - Rate limit configuration
 * @returns { allowed: boolean, remaining: number, resetTime: number }
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = {
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "60"),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000"),
  }
): {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  limit: number;
} {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  // Clean expired entries periodically (simple cleanup)
  if (Math.random() < 0.01) {
    cleanExpiredEntries();
  }

  if (!entry || now > entry.resetTime) {
    // First request or window expired
    const resetTime = now + config.windowMs;
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime,
    });

    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetTime,
      limit: config.maxRequests,
    };
  }

  // Within window, check limit
  if (entry.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: entry.resetTime,
      limit: config.maxRequests,
    };
  }

  // Increment counter
  entry.count += 1;
  rateLimitStore.set(identifier, entry);

  return {
    allowed: true,
    remaining: config.maxRequests - entry.count,
    resetTime: entry.resetTime,
    limit: config.maxRequests,
  };
}

/**
 * Clean expired entries from store
 */
function cleanExpiredEntries() {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}

/**
 * Get identifier from request (IP or wallet)
 */
export function getIdentifier(request: Request): string {
  // Try to get IP from headers (Vercel, Cloudflare)
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  const ip = forwarded?.split(",")[0] || realIp || "unknown";

  // Can also use wallet address from query params if available
  const url = new URL(request.url);
  const wallet = url.searchParams.get("wallet");

  return wallet || ip;
}

/**
 * Apply rate limit headers to response
 */
export function addRateLimitHeaders(
  headers: Headers,
  result: ReturnType<typeof checkRateLimit>
): void {
  headers.set("X-RateLimit-Limit", result.limit.toString());
  headers.set("X-RateLimit-Remaining", result.remaining.toString());
  headers.set("X-RateLimit-Reset", new Date(result.resetTime).toISOString());
}
