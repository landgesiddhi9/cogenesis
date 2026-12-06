import express from "express";
import cors from "cors";
import {
  NEWSLETTER_RATE_LIMIT,
  isNewsletterOriginAllowed,
  subscribeNewsletter,
  validateNewsletterPayload,
} from "./newsletter-core.js";
import { handleChatMessage } from "./chat-service.js";
import { isChatOriginAllowed, getClientIp, checkRateLimit } from "./chat-security.js";

const app = express();
const PORT = process.env.PORT || 3001;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const chatCors = cors({
  origin(origin, callback) {
    // Allow non-browser requests (no origin) or allowed origins
    if (!origin || isChatOriginAllowed(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS_NOT_ALLOWED"));
    }
  },
  methods: ["POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
  credentials: true,
});
const newsletterCors = cors({
  origin(origin, callback) {
    callback(null, isNewsletterOriginAllowed(origin));
  },
  methods: ["POST"],
  preflightContinue: true,
});
const newsletterJsonParser = express.json({ limit: "2kb" });

app.all("/api/newsletter", newsletterCors, async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({
      status: "error",
      code: "method_not_allowed",
    });
  }

  // Only the site itself may subscribe (blocks scripted signups without an Origin).
  if (!isNewsletterOriginAllowed(req.headers.origin)) {
    return res.status(403).json({ status: "error", code: "forbidden_origin" });
  }

  const rate = await checkRateLimit(getClientIp(req), NEWSLETTER_RATE_LIMIT);
  if (!rate.allowed) {
    return res.status(429).json({ status: "error", code: "rate_limited" });
  }

  if (!req.is("application/json")) {
    return res.status(400).json({ status: "error", code: "invalid_request" });
  }

  newsletterJsonParser(req, res, async (parseError) => {
    if (parseError) {
      return res.status(400).json({ status: "error", code: "invalid_request" });
    }

    const validation = validateNewsletterPayload(req.body);
    if (validation.status) {
      return res.status(validation.status).json({
        status: "error",
        code: validation.code,
      });
    }

    if (validation.honeypot) {
      return res.status(200).json({ status: "ok" });
    }

    try {
      await subscribeNewsletter(validation.email);
      return res.status(200).json({ status: "ok" });
    } catch {
      return res.status(503).json({
        status: "error",
        code: "newsletter_unavailable",
      });
    }
  });
});

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL,
  });
});

app.options("/api/chat", chatCors);

app.post("/api/chat", chatCors, async (req, res) => {
  // Rate limiting (10 requests per minute per IP)
  const clientIp = getClientIp(req);
  const rate = await checkRateLimit(clientIp);

  res.setHeader("X-RateLimit-Limit", "10");
  res.setHeader("X-RateLimit-Remaining", String(rate.remaining));
  res.setHeader("X-RateLimit-Mode", rate.mode);

  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.resetSeconds));
    return res.status(429).json({
      error: "You have reached the messaging limit (10 requests per minute). Please wait a moment before sending another message.",
      retryAfter: rate.resetSeconds,
    });
  }

  const { message, history } = req.body ?? {};

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "message is required" });
  }

  try {
    const result = await handleChatMessage({ message, history });
    return res.json(result);
  } catch (err) {
    console.error("[chat-api] request failed:", err.message);
    if (err.message.startsWith("VALIDATION_ERROR")) {
      return res.status(400).json({ error: err.message.replace("VALIDATION_ERROR: ", "") });
    }
    if (err.message.startsWith("TIMEOUT_ERROR")) {
      return res.status(504).json({
        error: "Our styling concierge took too long to formulate a response. Please try asking your question again in a moment.",
      });
    }
    return res.status(500).json({
      error: "Our styling concierge is momentarily unavailable. Please try again in a moment.",
    });
  }
});

// Generic CORS error handler
app.use((err, _req, res, next) => {
  if (err?.message === "CORS_NOT_ALLOWED") {
    return res.status(403).json({ error: "Origin not allowed" });
  }
  next(err);
});

app.listen(PORT, () => {
  console.log(
    `CoGenesis assistant server listening on http://localhost:${PORT} (model: ${MODEL})`
  );
});
