/**
 * Vercel Serverless Function: POST /api/chat
 * Handles CORS with allowed CoGenesis origins, rate limiting (10 req/min/IP),
 * and handles both Node.js (req, res) and Web standard (Request) runtimes.
 */
import { handleChatMessage } from "../server/chat-service.js";
import { isChatOriginAllowed, getClientIp, checkRateLimit } from "../server/chat-security.js";

function applyCorsHeaders(headersOrRes, origin) {
  if (origin && isChatOriginAllowed(origin)) {
    if (typeof headersOrRes.setHeader === "function") {
      headersOrRes.setHeader("Access-Control-Allow-Origin", origin);
      headersOrRes.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
      headersOrRes.setHeader("Access-Control-Allow-Headers", "Content-Type");
      headersOrRes.setHeader("Vary", "Origin");
    } else if (typeof headersOrRes.set === "function") {
      headersOrRes.set("Access-Control-Allow-Origin", origin);
      headersOrRes.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      headersOrRes.set("Access-Control-Allow-Headers", "Content-Type");
      headersOrRes.set("Vary", "Origin");
    }
  }
}

export default async function handler(req, res) {
  // -------------------------------------------------------------
  // Node.js Serverless Runtime (req, res)
  // -------------------------------------------------------------
  if (typeof res?.status === "function") {
    const origin = req.headers?.origin;

    // Only the site itself may chat: scripts that omit Origin would otherwise
    // spend Gemini credit.
    if (!origin || !isChatOriginAllowed(origin)) {
      return res.status(403).json({ error: "Origin not allowed" });
    }

    applyCorsHeaders(res, origin);

    if (req.method === "OPTIONS") {
      return res.status(204).end();
    }

    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).json({ error: "Method not allowed" });
    }

    // Rate Limiting (10 requests per minute per IP)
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

    try {
      const { message, history } = req.body ?? {};
      const result = await handleChatMessage({ message, history });
      return res.status(200).json(result);
    } catch (err) {
      console.error("[api/chat] Error:", err.message);
      if (err.message.startsWith("VALIDATION_ERROR")) {
        return res.status(400).json({ error: err.message.replace("VALIDATION_ERROR: ", "") });
      }
      if (err.message.startsWith("TIMEOUT_ERROR")) {
        return res.status(504).json({
          error: "Our styling concierge took too long to formulate a response. Please try asking your question again in a moment.",
        });
      }
      return res.status(500).json({
        error: "Our styling concierge is momentarily resting. Please try again shortly.",
      });
    }
  }

  // -------------------------------------------------------------
  // Web Standard Runtime (Request, Response)
  // -------------------------------------------------------------
  const origin = req.headers.get("origin");

  if (!origin || !isChatOriginAllowed(origin)) {
    return new Response(JSON.stringify({ error: "Origin not allowed" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
  });
  applyCorsHeaders(headers, origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== "POST") {
    headers.set("Allow", "POST");
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers,
    });
  }

  // Rate Limiting
  const clientIp = getClientIp(req);
  const rate = await checkRateLimit(clientIp);

  headers.set("X-RateLimit-Limit", "10");
  headers.set("X-RateLimit-Remaining", String(rate.remaining));
  headers.set("X-RateLimit-Mode", rate.mode);

  if (!rate.allowed) {
    headers.set("Retry-After", String(rate.resetSeconds));
    return new Response(
      JSON.stringify({
        error: "You have reached the messaging limit (10 requests per minute). Please wait a moment before sending another message.",
        retryAfter: rate.resetSeconds,
      }),
      { status: 429, headers },
    );
  }

  try {
    const body = await req.json();
    const result = await handleChatMessage({
      message: body?.message,
      history: body?.history,
    });
    return new Response(JSON.stringify(result), { status: 200, headers });
  } catch (err) {
    console.error("[api/chat] Web runtime error:", err.message);
    if (err.message.startsWith("VALIDATION_ERROR")) {
      return new Response(
        JSON.stringify({ error: err.message.replace("VALIDATION_ERROR: ", "") }),
        { status: 400, headers },
      );
    }
    if (err.message.startsWith("TIMEOUT_ERROR")) {
      return new Response(
        JSON.stringify({
          error: "Our styling concierge took too long to formulate a response. Please try asking your question again in a moment.",
        }),
        { status: 504, headers },
      );
    }
    return new Response(
      JSON.stringify({
        error: "Our styling concierge is momentarily resting. Please try again shortly.",
      }),
      { status: 500, headers },
    );
  }
}
