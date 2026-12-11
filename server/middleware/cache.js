import crypto from "crypto";

// High-speed in-memory micro-cache store for public read APIs
// Reduces DB queries from 1,000,000 to ~1 per minute during high traffic surges
const cacheStore = new Map();

/**
 * In-Memory Micro-Caching Middleware
 * @param {number} ttlSeconds - Cache duration in seconds (default: 60)
 * @param {string} cacheTag - Optional tag for selective cache invalidation
 */
export function microCache(ttlSeconds = 60, cacheTag = "general") {
  const ttlMs = ttlSeconds * 1000;

  return (req, res, next) => {
    // Only cache GET or HEAD requests
    if (req.method !== "GET" && req.method !== "HEAD") {
      return next();
    }

    // Do not cache authenticated calls or sensitive admin/request routes
    if (req.headers.authorization || req.query?._t || req.query?.bypass || req.originalUrl?.includes("/requests") || req.originalUrl?.includes("/admin")) {
      return next();
    }

    const key = req.originalUrl || req.url;
    const now = Date.now();
    const cached = cacheStore.get(key);

    if (cached && (now - cached.timestamp < ttlMs)) {
      // ETag validation for 304 Not Modified
      if (req.headers["if-none-match"] === cached.etag) {
        return res.status(304).end();
      }

      res.set("ETag", cached.etag);
      res.set("Cache-Control", `public, max-age=${ttlSeconds}, s-maxage=${ttlSeconds}, stale-while-revalidate=300`);
      res.set("X-Cache", "HIT");
      res.set("Content-Type", "application/json; charset=utf-8");
      return res.status(200).send(cached.body);
    }

    // Intercept res.json to capture ONLY successful 200 responses
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      try {
        if (res.statusCode === 200) {
          const jsonString = JSON.stringify(body);
          const etag = `W/"${crypto.createHash("md5").update(jsonString).digest("hex")}"`;

          cacheStore.set(key, {
            body: jsonString,
            etag,
            timestamp: Date.now(),
            tag: cacheTag
          });

          res.set("ETag", etag);
          res.set("Cache-Control", `public, max-age=${ttlSeconds}, s-maxage=${ttlSeconds}, stale-while-revalidate=300`);
          res.set("X-Cache", "MISS");
        }
      } catch {}

      return originalJson(body);
    };

    next();
  };
}

/**
 * Invalidate cached items by tag or URL prefix
 * @param {string} tagOrPrefix
 */
export function invalidateCache(tagOrPrefix) {
  if (!tagOrPrefix) {
    cacheStore.clear();
  } else {
    for (const [key, value] of cacheStore.entries()) {
      if (value.tag === tagOrPrefix || key.includes(tagOrPrefix)) {
        cacheStore.delete(key);
      }
    }
  }

  // Cross-worker broadcast in multi-core cluster
  if (process.send) {
    try {
      process.send({ type: "CACHE_INVALIDATE", tag: tagOrPrefix });
    } catch {}
  }
}

// Cluster worker listener: sync cache invalidation across all CPU worker threads
if (process.on) {
  process.on("message", (msg) => {
    if (msg && msg.type === "CACHE_INVALIDATE") {
      const tagOrPrefix = msg.tag;
      if (!tagOrPrefix) {
        cacheStore.clear();
      } else {
        for (const [key, value] of cacheStore.entries()) {
          if (value.tag === tagOrPrefix || key.includes(tagOrPrefix)) {
            cacheStore.delete(key);
          }
        }
      }
    }
  });
}
