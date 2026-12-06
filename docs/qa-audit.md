# CoGenesis production readiness audit

Audit date: 5 December 2026. Branch: `Rishita` (based on `8d6190c`).

How this was tested:
- read the code for every route, the bag, checkout, sign-in, chat and newsletter
- clicked through the real flows in a browser against the live Shopify store
- forced error cases (Shopify rejecting an add, expired bag, rate limits, bad origins, oversized bodies)
- ran an automated suite (`e2e/`) on desktop (1440×900), Windows laptop (1366×657) and phone (Pixel 7) sizes

Status column: **Fixed** = changed in this branch and covered by a test. **Open** = still needs work or a decision.

---

## 1. Inventory

### Routes (`src/App.tsx`)

| Route | Page | Data source |
|---|---|---|
| `/` | Home: hero, photo sections, brand story | Static images + Shopify (hero product link) |
| `/men/view-all`, `/collections/:handle` | Shop grid with filters, sort, category tabs | Shopify collections |
| `/men/best-sellers`, `/new-arrivals` | Product grids | Shopify |
| `/products/:handle` | Product page: gallery, colour, size, quantity, Add to Cart, Buy Now, wishlist, size guide, size finder, accordion, related, recently viewed | Shopify |
| `/cart` | Bag: quantity, remove, move to wishlist, checkout, "May interest you" quick-add | Shopify cart |
| `/wishlist` | Saved items | Browser storage + Shopify |
| `/search` | Search box + suggestions | Shopify |
| `/login` | "Continue to sign in" → Shopify's hosted sign-in (also creates accounts) | Shopify Customer Account API |
| `/account`, `/account/authorize` | Account menu, OAuth callback | Shopify Customer Account API |
| `/purchases`, `/returns` | Order history, returns | Shopify (orders) / none (returns) |
| `/privacy-policy`, `/refund-policy`, `/shipping-policy`, `/terms-and-conditions` | Policies with side nav | Shopify policies |
| `/about`, `/about-us` → `/about` | About Us | Static (copy partly DRAFT) |
| `/faqs`, `/contact`, `/fabric-and-care-guide` | Info pages | Static / Shopify page `fabric-guide` |
| `/launching-soon`, `/women`, `/women/*`, `/men/*`, `/fabric/*` | Launching-soon pages / redirects | Static |
| `*` | Redirects to `/` | — |

### Overlays and site-wide UI
Navbar (desktop mega menu, mobile drawer, search overlay, bag count), footer (newsletter form, links, social), "added to bag" toast, size guide drawer, size finder modal, quick-view image overlay, filter panel, sort dropdown, AI chat window.

### Backend
| Endpoint | Local (`server/index.js`) | Vercel (`api/`) | Protections |
|---|---|---|---|
| `POST /api/chat` | yes | `api/chat.js` | Allowed origins, 10/min/IP, 2000-char message, 8-message history, timeouts, model fallback |
| `POST /api/newsletter` | yes | `api/newsletter.js` | Allowed origins (now enforced), 5 per 10 min/IP (new), 2 KB body, honeypot, email validation |
| `GET /health`, `/api/health` | local only | — | — |

---

## 2. Findings

### P0: blockers (must fix before launch)

| # | Finding | Where | Status |
|---|---|---|---|
| P0-1 | **Fake orders shown to every visitor.** `/purchases` showed sample orders (COG-1024 etc., products not in the store) to anyone not signed in with Shopify, including signed-out visitors. | `src/pages/PurchasesPage.tsx` | **Fixed**: shows "Sign in to see your orders"; sample data removed. Returns page no longer shows sample returns either. |
| P0-2 | **Email/password accounts are fake.** "Create account" and "Sign in" store accounts only in the visitor's own browser (`localStorage` key `cogenesis_users`), **with the password in plain text**. Accounts don't exist anywhere else, don't work on another device, and anyone using that computer can read the password. "Forgot password" says "We've sent a password reset link" but sends nothing. | `src/components/LoginPage.tsx`, `src/utils/auth.ts` | **Fixed**: email/password, create-account and forgot-password forms removed; the panel only offers Shopify sign-in. Old browser-only sessions are rejected, and stored local accounts (with their passwords) are deleted from visitors' browsers on their next visit. If sign-in can't start, customers see a plain "unavailable" message and the technical reason goes to the console. |

### P1: high

| # | Finding | Where | Status |
|---|---|---|---|
| P1-1 | **Shoppers could lose their whole bag.** If Shopify rejected an add (e.g. not enough stock) or the network failed during an add, the app threw the existing bag away and started a new one with only the new item. Reproduced: a 2-item bag became a 1-item bag. A failed bag load on page open also discarded the bag. | `src/context/CartProvider.tsx`, `src/services/cart.service.ts` | **Fixed**: the bag is kept and the error is shown; a new bag is only started when Shopify says the old one no longer exists. Tests: "a rejected add keeps the existing bag", "an expired bag is replaced". |
| P1-2 | "Buy Now" had its own copy of the same bag-loss logic and didn't update the bag counter. | `src/pages/ProductDetailPage.tsx` | **Fixed**: uses the shared add-to-bag path. |
| P1-3 | **Newsletter could be abused by scripts.** No rate limit, and requests without an `Origin` header were processed, so a script could subscribe any list of emails to the store's marketing list (single opt-in). | `api/newsletter.js`, `server/index.js`, `server/newsletter-core.js` | **Fixed**: requests must come from the site (403 otherwise) and are limited to 5 per 10 minutes per IP. |
| P1-4 | **Chatbot sent customers to dead links**: `/account/purchases` (no such page, redirects home) and `/collections/pants` (store uses `trousers`). | `server/chat-service.js` | **Fixed**: `/purchases`, `/collections/trousers`. |
| P1-5 | **Chat rate limit is per server instance in production** unless Upstash Redis is configured. On Vercel each instance counts separately, so the real limit is much higher than 10/min, and every chat costs Gemini credits. Requests without an `Origin` (scripts) are allowed by design. | Vercel settings | **Open**: set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel. |
| P1-6 | Customer sign-in only works on `https://cogenesis.in`: the redirect address is hard-coded, so it can't be tested on localhost or Vercel previews. | `src/utils/shopifyAuth.ts` (`CUSTOMER_AUTH_REDIRECT_URI`) | **Fixed in code**: the return address now follows the site the customer is on (https only; plain-http localhost still uses cogenesis.in). **Open**: register each address in Shopify admin (see below). |

### P2: medium

| # | Finding | Where | Status |
|---|---|---|---|
| P2-1 | Chat showed a generic "couldn't reach" message for every error, including the rate limit. | `src/components/ChatAssistant.tsx` | **Fixed**: shows the server's message. |
| P2-2 | Checkout button stayed stuck on "Redirecting…" if the shopper came back from Shopify with Back. | `src/pages/CartPage.tsx` | **Fixed**. |
| P2-3 | "Privacy Policy" link on the login panel pointed to `#`. | `src/components/LoginPage.tsx` | **Fixed**. |
| P2-4 | "Continue with Google" actually started Shopify customer sign-in. Label was misleading. | `src/components/LoginPage.tsx` | **Fixed**: button now reads "Continue to sign in". |
| P2-5 | Returning newsletter subscribers can get "Something went wrong": Shopify's customer search sometimes misses an existing customer, then "Email has already been taken" is treated as a failure (seen in testing). | `server/newsletter-core.js` | **Fixed**: exact lookup by email (`customerByIdentifier`), and on "already taken" the existing customer is subscribed instead of failing. |
| P2-6 | Shipping promises disagree: product page says "Standard 5–7 business days. Express delivery available"; chatbot fallback says "3–5 business days" and is told never to promise express. ₹2,099 free-shipping threshold is hard-coded in 4 places. | `ProductDetailPage.tsx`, `ProductInfo.tsx`, `CartPage.tsx`, `faqData.ts`, `chat-service.js` | **Fixed**: chatbot now says standard 5–7 business days, express for select locations, matching the product page and FAQ. ₹2,099 is still repeated in 4 places. |
| P2-7 | Product cards are clickable `<div>`s, not links: can't be opened in a new tab, weaker for keyboard users and search engines. | `src/components/ProductCard.tsx` | Open: wrap in `<Link to=/products/...>`. |
| P2-8 | `/search?q=...` ignores the `q` parameter, so search results can't be linked or shared. | `src/pages/SearchPage.tsx` | Open |
| P2-9 | Gemini API key is sent in the URL query string, which can end up in logs. | `server/chat-service.js` | **Fixed**: sent in the `x-goog-api-key` header. |
| P2-10 | Off Vercel, the server trusts the `X-Real-IP` header, so anyone can bypass the rate limits by changing it. Fine on Vercel (the platform overwrites it). | `server/chat-security.js` | Open (only matters if you host elsewhere). |
| P2-11 | Bag quantity has no stock cap; the Storefront token lacks the `unauthenticated_read_product_inventory` scope, so the app can't show "only 2 left". | Shopify app settings | Open |
| P2-12 | "Buy Now" sends the shopper to checkout with **everything** in their bag, not just that item. | `ProductDetailPage.tsx` | **Fixed**: Buy Now checks out only that item in its own Shopify cart; the bag is left untouched. |
| P2-13 | The `GEMINI_MODEL` value in `.env` (`gemini-2.5-flash`) is ignored by the chat code (2.x models are skipped, so `gemini-3.5-flash-lite` is used), but `server/index.js` still reported the `.env` value in its startup log and `/health`. | **Fixed**: one validated model setting used everywhere; invalid or retired values are ignored with a log warning. Main model `gemini-3.5-flash-lite` (fast), backup `gemini-3.1-flash-lite`; replies that come back cut off are retried once. | `server/` | Open |

### P3: polish

| # | Finding | Status |
|---|---|---|
| P3-1 | Unknown URLs silently redirect to the home page instead of showing a 404 page (also bad for SEO). | Open |
| P3-2 | Chat replies could contain non-web links (`javascript:`); React 19 blocks them, but they're now rendered as plain text anyway. | **Fixed** |
| P3-3 | The closed filter panel is off-screen but still reachable with the keyboard. | Open |
| P3-4 | About Us page copy is partly drafted (marked `// DRAFT`). | Open |
| P3-5 | No per-page titles/descriptions (single-page app); search engines see the same title everywhere. | Open |
| P3-7 | Size guide told customers to measure the chest "straight across the garment" (half the chest), while the chart and the Size Recommender use full body chest. Chatbot size answers differed from the Size Recommender for in-between measurements (2 of 8 tested), and it sometimes linked products that don't exist. | **Fixed**: wording now says measure around the chest; the chatbot uses the same size calculator as the Size Recommender (8 of 8 matched); product links not in the catalog are pointed to the collection. |
| P3-6 | Chatbot answered general questions (geography, code, other brands). | **Fixed**: answers only CoGenesis topics (products, sizing, styling with CoGenesis pieces, orders, shipping, returns, the site) and politely declines everything else, including attempts to override its instructions. |

### Checked and fine
No console errors on any page; no sideways overflow at any tested size; missing product/collection/login-code show proper messages; size is required before adding; add/increase/decrease/remove and reload keep the bag correct; bag counter stays in sync; chat rejects other websites (403), empty messages (400), oversized bodies (413), and rate-limits at 10/min with `Retry-After`; newsletter validates email, size and content type, and silently accepts bot honeypot hits.

### Not covered
- Real Shopify checkout and payment (the suite stops at the redirect to Shopify).
- Signing in with a real Shopify customer account and viewing real orders (needs the production domain, see P1-6). Locally `VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` is not set, so the "goes to Shopify's sign-in page" test skips itself.
- Size guide and size finder calculations, filter/sort combinations, wishlist across devices: checked to load without errors, not tested in depth.
- Real Safari/iPhone and Firefox (tests run in Chromium with device emulation).

---

## 3. Automated tests

Files: `playwright.config.ts`, `e2e/storefront.spec.ts`, `e2e/api.spec.ts`.

```bash
npm run server            # terminal 1: local API on :3001 (needed for test:api)
npm run test:e2e          # everything: storefront on 3 screen sizes + API
npm run test:api          # API only
npm run test:report       # open the HTML report of the last run
```

Run against a deployment instead of localhost:

```bash
E2E_BASE_URL=https://<preview>.vercel.app npx playwright test --project=desktop --project=mobile
API_BASE_URL=https://cogenesis.in SITE_ORIGIN=https://cogenesis.in npm run test:api
```

The tests never place an order, never send a real email to the newsletter and never call Gemini (set `E2E_ALLOW_AI=1` to include one real chat call). They do create throwaway Shopify carts, which expire on their own.

Last run: 127 passed, 4 skipped. Storefront: 40 tests × 3 sizes, of which the Shopify sign-in redirect test skipped on each size because `VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` isn't set locally. API: 10 passed, 1 skipped (the opt-in Gemini call).
