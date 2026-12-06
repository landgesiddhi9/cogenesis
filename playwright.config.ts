import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests for the CoGenesis storefront and its API.
 *
 * Storefront tests: run against the Vite dev server (started automatically) or
 * any deployed URL via E2E_BASE_URL, e.g. a Vercel preview:
 *   E2E_BASE_URL=https://my-preview.vercel.app npx playwright test
 *
 * API tests (e2e/api.spec.ts): run against API_BASE_URL (default: the local
 * Express server, `npm run server`, on http://localhost:3001). They never send
 * a valid chat message or a real email, so they cost nothing and create no
 * Shopify customers.
 */
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:5173";
const useLocalServer = !process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  // Cart tests share one Shopify storefront; keep them sequential.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop",
      testIgnore: /api\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      // Typical Windows laptop: 1366x768 screen minus browser chrome and taskbar
      name: "windows-laptop",
      testIgnore: /api\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 657 } },
    },
    {
      name: "mobile",
      testIgnore: /api\.spec\.ts/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "api",
      testMatch: /api\.spec\.ts/,
    },
  ],
  webServer: useLocalServer
    ? {
        command: "npm run dev -- --port 5173 --strictPort",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 120_000,
      }
    : undefined,
});
