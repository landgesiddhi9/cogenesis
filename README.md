# COGENESIS

The online store for **COGENESIS**, a contemporary menswear label focused on linen and quiet luxury ([cogenesis.in](https://cogenesis.in)).

The site is a React + TypeScript single-page app built on Shopify's **Storefront API**. Shopify supplies the products, collections, cart, checkout, customer accounts, policies and content pages. A small Node back end runs the AI shopping assistant and the newsletter signup.

## Features

- **Shopping:** home page, collections with filters and sorting, best sellers, new arrivals, and search (a full page and an overlay)
- **Product pages:** image gallery, colour and size selection, size guide, size recommender, quick view, recently viewed and related products
- **Cart and checkout:** a Shopify cart with an "added to bag" notice; checkout happens on Shopify's hosted checkout page (see [docs/shopify-checkout.md](docs/shopify-checkout.md))
- **Wishlist:** saved in the browser and filled in with live product data
- **Customer accounts:** Shopify Customer Account sign-in (OAuth with PKCE), account page and order history
- **Content pages:** About Us, FAQ, Contact, Fabric & Care Guide (a Shopify page) and the four store policies, loaded from Shopify
- **AI concierge:** a chat assistant powered by Google Gemini that answers using live catalogue and policy data from Shopify
- **Newsletter signup:** adds the customer to Shopify with email-marketing consent through the Admin API
- **"Launching soon" pages** for the Women and Fabric sections

## Tech stack

| Area | Tools |
|---|---|
| Front end | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Framer Motion, React Icons |
| Commerce | Shopify Storefront API (GraphQL), Customer Account API, Admin API (newsletter) |
| Back end | Express 5 for local development; Vercel serverless functions in production |
| AI | Google Gemini (`generateContent` REST API) |
| Rate limiting | Upstash Redis / Vercel KV, with an in-memory fallback |

## Getting started

### Requirements
- Node.js 22.12 or newer
- A Shopify store with a Storefront API access token
- *(Optional)* a Gemini API key for the chat assistant, and a Shopify app with Admin API access for the newsletter

### Install and run

```bash
npm install
cp .env.example .env      # then fill in your values (see below)
npm run dev               # front end on http://localhost:5173
npm run server            # back end on http://localhost:3001 (chat + newsletter)
```

During development, Vite forwards `/api/chat` and `/api/newsletter` to the back end on port 3001 (see `vite.config.ts`), so run both commands in separate terminals. The site works without the back end; only the chat assistant and newsletter signup need it.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run server` | Start the Express back end (loads `.env` if present) |
| `npm run build` | Type-check (`tsc -b`) and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env`; it is already in `.gitignore`.

Variables starting with `VITE_` are built into the browser bundle, so they must only hold public values. Keep secrets in the server-only variables.

### Front end (public)

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SHOPIFY_STORE_DOMAIN` | Yes | Store domain, e.g. `your-store.myshopify.com` |
| `VITE_SHOPIFY_STOREFRONT_TOKEN` | Yes | Storefront API public access token |
| `VITE_SHOPIFY_API_VERSION` | No | Storefront API version (defaults to `2025-01`) |
| `VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID` | For sign-in | Customer Account API client ID |
| `VITE_CHAT_API_URL` | No | Base URL of the chat back end. Leave empty to use `/api/chat` on the same site |

### Back end (server only)

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | For chat | Google Gemini API key |
| `GEMINI_MODEL` | No | Override the chat model. Leave unset to use the default (`gemini-3.5-flash-lite`); retired `gemini-2.x` or invalid values are ignored |
| `SHOPIFY_STORE_DOMAIN` | For newsletter | Store domain for the Admin API |
| `SHOPIFY_CLIENT_ID` / `SHOPIFY_CLIENT_SECRET` | For newsletter | Shopify app credentials used to get an Admin API token |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Recommended in production | Shared chat rate limit (10 messages per minute per IP). `KV_REST_API_URL` / `KV_REST_API_TOKEN` also work |
| `ALLOWED_PREVIEW_ORIGIN` | No | One extra HTTPS origin allowed to call the chat API, e.g. a Vercel preview URL |
| `PORT` | No | Port for `npm run server` (default `3001`) |

The chat back end also reads `VITE_SHOPIFY_STORE_DOMAIN` and `VITE_SHOPIFY_STOREFRONT_TOKEN` to load the catalogue it answers from.

## Project structure

```
api/                 Vercel serverless functions (production): chat.js, newsletter.js
server/              Shared back-end logic and the local Express server
  index.js             Express app for local development
  chat-service.js      Gemini call, Shopify catalogue/policy context, model fallback
  chat-security.js     Allowed origins, client IP, rate limiting
  newsletter-core.js   Validation and Shopify Admin API newsletter signup
src/
  pages/             One component per route (collection, product, cart, account, about, ...)
  components/        Shared UI (navbar, footer, product cards, chat assistant, ...)
    ProductDetail/     Product page pieces (gallery, info, size guide, ...)
  context/ hooks/    Cart and wishlist state
  services/          Data access: each service calls the Storefront API
  graphql/           Storefront API queries, mutations and fragments
  api/client.ts      Shared GraphQL request helper
  lib/ utils/        Shopify config, data mapping, auth, pricing, variants, storage
  data/              Static content (FAQ, home page media)
  types/             TypeScript types
public/              Static assets (images, icons, manifest)
docs/                Notes, e.g. shopify-checkout.md
```

Routes are defined in [`src/App.tsx`](src/App.tsx). Pages are loaded lazily.

## Deployment

The site is deployed on **Vercel**:

- Vite builds the front end into `dist/`.
- Files in `api/` become serverless functions at `/api/chat` and `/api/newsletter`.
- `vercel.json` sends every non-`/api` path to `index.html` so client-side routing works, and gives the chat function up to 15 seconds.

Add the environment variables above in the Vercel project settings. Set up Upstash Redis (or Vercel KV) so the chat rate limit is shared across serverless instances.

Allowed origins for the chat and newsletter APIs are set in `server/chat-security.js` and `server/newsletter-core.js` (`cogenesis.in`, `www.cogenesis.in` and localhost). Update them if the domain changes.

## Notes

- **Customer sign-in redirect:** the OAuth redirect URI is set to `https://cogenesis.in/account/authorize` in `src/utils/shopifyAuth.ts`, so sign-in only completes on the production domain.
- **Orders and returns:** Purchases loads real orders for Shopify sign-ins but shows sample orders for other sessions, and Returns only shows sample data. Both use `src/data/mockData.ts`.
- **Checkout:** see [docs/shopify-checkout.md](docs/shopify-checkout.md) for how checkout works and the options for a custom order confirmation page.
