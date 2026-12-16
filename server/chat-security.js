/**
 * CoGenesis Chat Security Module
 * Provides origin validation, client IP resolution, and rate limiting (10 req/min/IP).
 */

const ALLOWED_EXACT_ORIGINS = new Set([
  "https://cogenesis.in",
  "https://www.cogenesis.in",
]);

const ALLOWED_LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1"]);
const ALLOWED_DEV_PORTS = new Set(["5173", "5174", "3000", "3001", "4173"]);

const RATE_LIMIT_WINDOW_SECONDS = 60; // 1 minute window
const RATE_LIMIT_MAX_REQUESTS = 10;   // 10 requests per minute

// In-memory sliding window cache for local development and single-instance fallback
const localRateLimitMap = new Map();
let hasLoggedProductionWarning = false;

// Periodic cleanup of stale local entries every 2 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of localRateLimitMap.entries()) {
    if (now - record.resetTime > (record.windowSeconds || RATE_LIMIT_WINDOW_SECONDS) * 1000) {
      localRateLimitMap.delete(key);
    }
  }
}, 2 * 60 * 1000).unref?.();

/**
 * Validates and normalizes the optional ALLOWED_PREVIEW_ORIGIN environment variable.
 * Must be HTTPS, cannot contain wildcards, and must be a canonical origin without path/query/hash.
 */
function getValidatedPreviewOrigin() {
  const raw = process.env.ALLOWED_PREVIEW_ORIGIN?.trim();
  if (!raw || raw.includes("*")) {
    return null;
  }

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") {
      return null;
    }
    const canonical = `${parsed.protocol}//${parsed.host}`;
    if (
      canonical !== raw ||
      (parsed.pathname !== "/" && parsed.pathname !== "") ||
      parsed.search ||
      parsed.hash
    ) {
      return null;
    }
    return canonical;
  } catch {
    return null;
  }
}

/**
 * Validates whether the incoming Origin header is an approved CoGenesis domain or development host.
 * Strictly enforces exact matches:
 * 1. https://cogenesis.in and https://www.cogenesis.in
 * 2. http://localhost and http://127.0.0.1 on permitted development ports (5173, 3000, 3001, 4173)
 * 3. Exactly configured ALLOWED_PREVIEW_ORIGIN (if explicitly provided and valid HTTPS)
 * Arbitrary cogenesis-*.vercel.app or *.vercel.app origins are strictly rejected.
 */
export function isChatOriginAllowed(origin) {
  if (!origin || typeof origin !== "string") return false;
  const cleanOrigin = origin.trim();

  let url;
  try {
    url = new URL(cleanOrigin);
  } catch {
    return false;
  }

  // Ensure origin string has no path, query, hash, or credentials
  const canonicalOrigin = `${url.protocol}//${url.host}`;
  if (canonicalOrigin !== cleanOrigin) {
    return false;
  }

  // 1. Exact match for verified production domains
  if (ALLOWED_EXACT_ORIGINS.has(canonicalOrigin)) {
    return true;
  }

  // 2. Localhost development only with explicitly permitted development ports
  if (url.protocol === "http:" && ALLOWED_LOCAL_HOSTNAMES.has(url.hostname)) {
    if (ALLOWED_DEV_PORTS.has(url.port)) {
      return true;
    }
    return false;
  }

  // 3. Optional explicitly configured preview deployment (exact match only)
  const configuredPreview = getValidatedPreviewOrigin();
  if (configuredPreview && canonicalOrigin === configuredPreview) {
    return true;
  }

  return false;
}

/**
 * Extracts the real client IP address.
 * On Vercel, x-real-ip is set authoritatively by the edge proxy.
 * In local development without an edge proxy, socket remoteAddress is preferred over spoofable headers.
 */
export function getClientIp(reqOrHeaders) {
  const isVercel = Boolean(process.env.VERCEL);

  // A Web Request carries its headers in a Headers object: read from that,
  // otherwise every visitor would share one "127.0.0.1" rate-limit bucket.
  if (typeof reqOrHeaders?.headers?.get === "function") {
    reqOrHeaders = reqOrHeaders.headers;
  }

  // Check if Web Request (Headers object)
  if (typeof reqOrHeaders?.get === "function") {
    const realIp = reqOrHeaders.get("x-real-ip")?.trim();
    if (realIp) return realIp;

    if (isVercel) {
      const forwarded = reqOrHeaders.get("x-forwarded-for");
      if (forwarded) {
        const first = forwarded.split(",")[0]?.trim();
        if (first) return first;
      }
    }
    return "127.0.0.1";
  }

  // Node.js IncomingMessage (req)
  const headers = reqOrHeaders?.headers || {};
  const realIp = (typeof headers["x-real-ip"] === "string" ? headers["x-real-ip"] : "")?.trim();
  if (realIp) return realIp;

  if (isVercel) {
    const forwarded = typeof headers["x-forwarded-for"] === "string" ? headers["x-forwarded-for"] : "";
    if (forwarded) {
      const first = forwarded.split(",")[0]?.trim();
      if (first) return first;
    }
  }

  const socketIp = reqOrHeaders?.socket?.remoteAddress;
  if (typeof socketIp === "string" && socketIp.trim()) {
    return socketIp.replace(/^::ffff:/, "").trim();
  }

  return "127.0.0.1";
}

/**
 * Evaluates rate limit for a client IP using an atomic Redis script or in-memory fallback.
 * Fixes TTL reset: expiry is set only on window initialization (when count === 1).
 */
export async function checkRateLimit(ip, options = {}) {
  // Defaults keep the chat limit (10 per minute). Other endpoints pass their
  // own prefix/limit/window so their counters are separate.
  const {
    prefix = "chat_rl",
    maxRequests = RATE_LIMIT_MAX_REQUESTS,
    windowSeconds = RATE_LIMIT_WINDOW_SECONDS,
  } = options;
  const safeIp = `${prefix}:${(ip || "unknown").replace(/[^a-zA-Z0-9:._-]/g, "")}`;
  const now = Date.now();

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  // 1. Upstash Redis / Vercel KV Atomic Rate Limiter
  if (upstashUrl && upstashToken) {
    try {
      const key = safeIp;

      // Atomic Lua script: INCR and only set EXPIRE on first hit (c == 1). Return {current, ttl}.
      const luaScript =
        "local c = redis.call('INCR', KEYS[1]); " +
        "if c == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; " +
        "local t = redis.call('TTL', KEYS[1]); " +
        "return {c, t};";

      const response = await fetch(`${upstashUrl}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(["EVAL", luaScript, 1, key, windowSeconds]),
        signal: AbortSignal.timeout(1500),
      });

      if (response.ok) {
        const json = await response.json();
        // Upstash EVAL returns array [count, ttl] in json.result
        const [currentCount, ttl] = Array.isArray(json?.result)
          ? json.result
          : [1, windowSeconds];

        const allowed = currentCount <= maxRequests;
        const resetSeconds = typeof ttl === "number" && ttl > 0 ? ttl : windowSeconds;

        return {
          allowed,
          remaining: Math.max(0, maxRequests - currentCount),
          resetSeconds,
          mode: "distributed_redis",
        };
      }
    } catch (err) {
      console.warn("[chat-security] Upstash rate limit request error, falling back:", err.message);
    }
  }

  // 2. In-memory rate limiter fallback
  const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  if (!hasLoggedProductionWarning && isProduction && (!upstashUrl || !upstashToken)) {
    console.warn(
      "[CONFIG WARNING] Distributed rate limiting is INACTIVE on Vercel production: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not configured. Active rate limiter is instance-local and does NOT synchronize across distributed Vercel serverless containers."
    );
    hasLoggedProductionWarning = true;
  }

  let record = localRateLimitMap.get(safeIp);

  if (!record || now - record.resetTime > windowSeconds * 1000) {
    record = { count: 1, resetTime: now, windowSeconds };
    localRateLimitMap.set(safeIp, record);
    return {
      allowed: true,
      remaining: maxRequests - 1,
      resetSeconds: windowSeconds,
      mode: "local_memory_fallback",
    };
  }

  record.count += 1;
  const resetSeconds = Math.max(
    1,
    Math.ceil((record.resetTime + windowSeconds * 1000 - now) / 1000)
  );

  return {
    allowed: record.count <= maxRequests,
    remaining: Math.max(0, maxRequests - record.count),
    resetSeconds,
    mode: "local_memory_fallback",
  };
}
