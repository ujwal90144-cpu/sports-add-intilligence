const config = require("../config/env");
const { AppError } = require("../utils/errors");

/**
 * Creates a lightweight in-memory sliding-window rate limiter per client IP.
 */
function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests. Please try again shortly.",
} = {}) {
  const hits = new Map();

  // Periodically prune expired buckets to keep memory bounded
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  if (typeof timer.unref === "function") {
    timer.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    if (config.nodeEnv === "test" && process.env.ENABLE_TEST_RATE_LIMIT !== "true") {
      return next();
    }

    const clientIp = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    let bucket = hits.get(clientIp);

    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      hits.set(clientIp, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(max - bucket.count, 0);
    const retryAfterSec = Math.max(Math.ceil((bucket.resetAt - now) / 1000), 1);

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (bucket.count > max) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return next(new AppError(message, 429, "RATE_LIMIT_EXCEEDED"));
    }

    return next();
  };
}

module.exports = { createRateLimiter };
