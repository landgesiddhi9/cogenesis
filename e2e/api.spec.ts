import { test, expect } from "@playwright/test";

/**
 * API checks for /api/chat and /api/newsletter.
 *
 * Default target is the local Express server (`npm run server`, port 3001).
 * Point at a deployment with API_BASE_URL and SITE_ORIGIN, e.g.
 *   API_BASE_URL=https://cogenesis.in SITE_ORIGIN=https://cogenesis.in npx playwright test --project=api
 *
 * None of these tests send a valid chat message or a real email address, so
 * they make no Gemini calls and create no Shopify customers. Rate-limit tests
 * use invalid payloads because the limit is counted before validation.
 *
 * Set E2E_ALLOW_AI=1 to also run one real chat request (small Gemini cost).
 */
const API = process.env.API_BASE_URL ?? "http://localhost:3001";
const ORIGIN = process.env.SITE_ORIGIN ?? "http://localhost:5173";
// A unique client IP per run keeps rate-limit tests independent locally. On
// Vercel the platform overwrites X-Real-IP, so run those tests once a window.
const runIp = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

const json = (extra: Record<string, string> = {}) => ({
  "Content-Type": "application/json",
  Origin: ORIGIN,
  ...extra,
});

test.describe("/api/chat", () => {
  test("rejects other websites (403)", async ({ request }) => {
    const res = await request.post(`${API}/api/chat`, {
      headers: json({ Origin: "https://evil.example" }),
      data: { message: "hi" },
    });
    expect(res.status()).toBe(403);
  });

  test("rejects requests without the site's Origin (403)", async ({ request }) => {
    const res = await request.post(`${API}/api/chat`, {
      headers: { "Content-Type": "application/json" },
      data: { message: "hi" },
    });
    expect(res.status()).toBe(403);
  });

  test("rejects an empty message (400)", async ({ request }) => {
    const res = await request.post(`${API}/api/chat`, {
      headers: json({ "X-Real-IP": `${runIp}1` }),
      data: { message: "   " },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toBeTruthy();
  });

  test("rejects non-POST methods", async ({ request }) => {
    const res = await request.get(`${API}/api/chat`, { headers: { Origin: ORIGIN } });
    expect([404, 405]).toContain(res.status());
  });

  test("rejects oversized bodies", async ({ request }) => {
    const res = await request.post(`${API}/api/chat`, {
      headers: json({ "X-Real-IP": `${runIp}2` }),
      data: { message: "a".repeat(300_000) },
    });
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
  });

  test("rate-limits at 10 requests per minute (429 + Retry-After)", async ({ request }) => {
    const ip = `${runIp}3`;
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await request.post(`${API}/api/chat`, {
        headers: json({ "X-Real-IP": ip }),
        data: { message: "" },
      });
      statuses.push(res.status());
      if (res.status() === 429) {
        expect(Number(res.headers()["retry-after"])).toBeGreaterThan(0);
        expect((await res.json()).error).toMatch(/limit/i);
      }
    }
    expect(statuses.slice(0, 10).every((s) => s === 400)).toBe(true);
    expect(statuses[10]).toBe(429);
  });

  test("real reply from the assistant", async ({ request }) => {
    test.skip(!process.env.E2E_ALLOW_AI, "Set E2E_ALLOW_AI=1 to call Gemini");
    const res = await request.post(`${API}/api/chat`, {
      headers: json({ "X-Real-IP": `${runIp}4` }),
      data: { message: "What fabrics do you use?" },
      timeout: 20_000,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(typeof body.reply).toBe("string");
    // Links must point at pages that exist on the site.
    for (const [, path] of body.reply.matchAll(/\]\((\/[^)]+)\)/g)) {
      expect(path).not.toMatch(/^\/account\/purchases|^\/collections\/pants/);
    }
  });
});

test.describe("/api/newsletter", () => {
  test("rejects requests without the site's Origin (403)", async ({ request }) => {
    const res = await request.post(`${API}/api/newsletter`, {
      headers: { "Content-Type": "application/json" },
      data: { email: "not-an-email" },
    });
    expect(res.status()).toBe(403);
  });

  test("rejects an invalid email (400)", async ({ request }) => {
    const res = await request.post(`${API}/api/newsletter`, {
      headers: json({ "X-Real-IP": `${runIp}5` }),
      data: { email: "not-an-email" },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).code).toBe("invalid_email");
  });

  test("silently accepts bots that fill the hidden field", async ({ request }) => {
    const res = await request.post(`${API}/api/newsletter`, {
      headers: json({ "X-Real-IP": `${runIp}6` }),
      data: { email: "bot@example.com", company: "Bot Inc" },
    });
    expect(res.status()).toBe(200);
  });

  test("rejects non-JSON bodies (400)", async ({ request }) => {
    const res = await request.post(`${API}/api/newsletter`, {
      headers: { "Content-Type": "text/plain", Origin: ORIGIN, "X-Real-IP": `${runIp}7` },
      data: "email=a@b.com",
    });
    expect(res.status()).toBe(400);
  });

  test("rate-limits signups at 5 per 10 minutes (429)", async ({ request }) => {
    const ip = `${runIp}8`;
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await request.post(`${API}/api/newsletter`, {
        headers: json({ "X-Real-IP": ip }),
        data: { email: "not-an-email" },
      });
      statuses.push(res.status());
    }
    expect(statuses.slice(0, 5).every((s) => s === 400)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});
