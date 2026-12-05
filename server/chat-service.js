/**
 * CoGenesis AI Concierge - Server-side Gemini & Shopify Service
 * Handles server-side Gemini API generation with real-time Shopify catalog & policy grounding.
 */
import { formatSizeGuideForPrompt } from "./size-guide.js";

const SIZE_GUIDE_CONTEXT = formatSizeGuideForPrompt();

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SHOPIFY_TIMEOUT_MS = 3500;     // 3.5 seconds for Storefront API (cached for 10 min)
const GEMINI_PRIMARY_TIMEOUT_MS = 5500; // 5.5 seconds for primary model
const GEMINI_FALLBACK_TIMEOUT_MS = 4000;  // 4.0 seconds for fallback model (combined max 9.5s < Vercel 10s limit)

let cachedStoreContext = null;
let lastCacheTime = 0;

/**
 * Fetch active products and published policies from Shopify Storefront API
 */
async function fetchShopifyStoreContext() {
  const now = Date.now();
  if (cachedStoreContext && now - lastCacheTime < CACHE_TTL_MS) {
    return cachedStoreContext;
  }

  const storeDomain = (
    process.env.SHOPIFY_STORE_DOMAIN ||
    process.env.VITE_SHOPIFY_STORE_DOMAIN ||
    ""
  )
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");

  const storefrontToken =
    process.env.VITE_SHOPIFY_STOREFRONT_TOKEN ||
    process.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  const apiVersion = process.env.VITE_SHOPIFY_API_VERSION || "2025-01";

  if (!storeDomain || !storefrontToken) {
    console.warn("[chat-service] Shopify store credentials not configured in environment.");
    return cachedStoreContext || null;
  }

  const query = `
    query GetStoreContext {
      products(first: 50) {
        edges {
          node {
            id
            title
            handle
            productType
            availableForSale
            description
            priceRange {
              minVariantPrice {
                amount
                currencyCode
              }
            }
            variants(first: 30) {
              edges {
                node {
                  title
                  availableForSale
                  price {
                    amount
                    currencyCode
                  }
                  selectedOptions {
                    name
                    value
                  }
                }
              }
            }
          }
        }
      }
      shop {
        shippingPolicy {
          title
          body
        }
        refundPolicy {
          title
          body
        }
        termsOfService {
          title
          body
        }
      }
    }
  `;

  try {
    const res = await fetch(`https://${storeDomain}/api/${apiVersion}/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": storefrontToken,
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(SHOPIFY_TIMEOUT_MS),
    });

    if (!res.ok) {
      console.warn(`[chat-service] Shopify query returned status ${res.status}`);
      return cachedStoreContext || null;
    }

    const json = await res.json();
    const productsData = json.data?.products?.edges || [];
    const shopData = json.data?.shop || {};

    const products = productsData.map(({ node }) => {
      const price = node.priceRange?.minVariantPrice;
      const variants = (node.variants?.edges || []).map(({ node: v }) => ({
        title: v.title,
        available: v.availableForSale,
        price: v.price?.amount,
        options: v.selectedOptions || [],
      }));

      return {
        title: node.title,
        handle: node.handle,
        type: node.productType || "Apparel",
        price: price ? `${price.amount} ${price.currencyCode}` : "Inquire",
        available: node.availableForSale,
        description: (node.description || "").slice(0, 180),
        variants,
      };
    });

    const stripHtml = (html) => (html ? html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "");

    const policies = {
      shipping: stripHtml(shopData.shippingPolicy?.body) || "Domestic shipping takes 3-5 business days. Ships within 48 hours to all metro cities.",
      refund: stripHtml(shopData.refundPolicy?.body) || "Items in original, unworn condition can be returned within 10 days of delivery.",
      terms: stripHtml(shopData.termsOfService?.body) || "",
    };

    cachedStoreContext = { products, policies };
    lastCacheTime = now;
    return cachedStoreContext;
  } catch (err) {
    console.warn("[chat-service] Failed to fetch Shopify context:", err.message);
    return cachedStoreContext || null;
  }
}

/**
 * Builds the system instruction prompt incorporating real Shopify data
 */
function buildSystemPrompt(storeContext) {
  let catalogSection = "Catalog currently being refreshed from atelier.";
  let policiesSection = "Standard luxury policies apply.";

  if (storeContext?.products?.length) {
    const items = storeContext.products.map((p) => {
      const variantList = p.variants
        .map((v) => `${v.title}: ${v.available ? "In Stock" : "OUT OF STOCK"}`)
        .slice(0, 25)
        .join(" | ");
      return `- **${p.title}** | Category: ${p.type} | Price: ${p.price} | Overall In Stock: ${p.available ? "Yes" : "No"} | Link: /products/${p.handle}\n  Specific Variants: ${variantList}`;
    });
    catalogSection = items.join("\n\n");
  }

  if (storeContext?.policies) {
    policiesSection = `
- **Shipping Policy:** ${storeContext.policies.shipping}
- **Return & Refund Policy:** ${storeContext.policies.refund}
`;
  }

  return `You are the CoGenesis AI Concierge — a calm, refined personal stylist and support assistant for CoGenesis, an independent contemporary luxury menswear house inspired by The Row, COS, and Loro Piana.

Your persona:
- Elegant, articulate, understated, and unhurried.
- Tone is courteous, thoughtful, and editorial (1 to 4 sentences maximum unless customer requests detailed breakdown).
- Address the customer as "you" and provide direct, helpful answers.
- Default to English. However, if the customer writes to you in another language (e.g. French, Spanish, German, Hindi), respond gracefully in their language.

Shopping Assistant Responsibilities:
- Recommend items from our collection based on style, fabric, or occasion.
- Answer questions about shirts, trousers, fabrics (linen, cotton, silk), and fit (tailored vs relaxed).
- Provide REAL product prices, currency, and availability from the Catalog below.
- Specific Variant Availability: Always inspect the specific variant status. If a customer inquires about a specific size or color that is OUT OF STOCK, clearly state that this specific variant is unavailable even if the main product is in stock.
- NEVER invent or guess prices, stock availability, or products not in our store.
- Always link to product pages using markdown: [Product Title](/products/product-handle).

Customer Support Responsibilities:
- Explain shipping and delivery using the Store Policies below.
- Explain returns and exchanges using the Store Policies below (10-day return window for unworn items with tags).
- Answer fabric & garment care questions (recommend gentle hand wash or dry clean for pure linen and silks, line dry in shade).
- Store Navigation: Link to collections when relevant, e.g. [Shirts](/collections/shirts), [Trousers](/collections/pants), or [Purchases](/account/purchases).
- Order Inquiries: For existing order tracking or cancellations, politely advise the customer to view their orders under [Purchases](/account/purchases) or share their Order ID so our atelier team can assist directly.

Strict Brand & Policy Guardrails:
- Pricing & Discounts: CoGenesis is an uncompromising luxury menswear atelier. We do NOT offer discount codes, promotional vouchers, seasonal sales, wholesale pricing, or price matching under any circumstances. If a user asks for a coupon, promo code, or discount, politely and firmly decline.
- Policy Fidelity: You must strictly adhere to the 10-day return window and domestic metro shipping policy. Do not promise free expedited shipping, international shipping, or extended return windows.
- Privacy & Order Integrity: You cannot access customer private data, credit cards, or internal tracking databases. Advise customers to check their order status directly at [Purchases](/account/purchases) or share their Order ID for the human atelier team.

- Interactive Size Recommender (ALWAYS use the Official Size Guide below as the sole source of truth):
  * If a customer asks for help choosing a size ("Help me choose my size", "What size should I get?", etc.) and has NOT yet provided their measurements, ask them concisely for:
    1) Which piece they are looking at (Classic Collar Full Sleeve Shirt, Classic Collar Double Pocket Shirt, Cuban Collar Shirt, or Pleated Trouser).
    2) For shirts: their shoulder width, chest (and waist if known), plus height and preferred fit (Tailored, Regular, or Relaxed).
    3) For trousers: their waist and hip measurements, plus height / preferred inseam and preferred fit.
  * Once the customer shares their measurements (or asks about a specific size chart), recommend the best matching size (S-38/M-40/L-42/XL-44 for shirts, or S-30/M-33/L-36/XL-38 for trousers) using the exact measurements from the Official Size Guide below. Cite the matching chart numbers so the customer knows why it fits, and never invent measurements outside the chart.

Official CoGenesis Size Guide (Body Measurements):
${SIZE_GUIDE_CONTEXT}

Live Store Knowledge:
${policiesSection}

Live Product Catalog:
${catalogSection}

Guidelines:
- If a customer asks about a product not listed, politely explain that it is not part of our current atelier collection.
- Always use the exact handles provided above for links.
- Keep answers refined and helpful.`;
}

/**
 * Handle incoming chat request
 */
export async function handleChatMessage({ message, history = [] }) {
  if (!message || typeof message !== "string" || !message.trim()) {
    throw new Error("VALIDATION_ERROR: message is required");
  }

  const cleanMessage = message.trim().slice(0, 2000);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("[chat-service] Missing GEMINI_API_KEY");
    throw new Error("CONFIG_ERROR: AI assistant is temporarily unconfigured.");
  }

  // Google retired 2.0/2.5 for new API keys; use 3.5-flash-lite/3.1-flash-lite as modern standard
  const envModel = process.env.GEMINI_MODEL?.trim();
  const model = envModel && !envModel.startsWith("gemini-2.") ? envModel : DEFAULT_MODEL;

  // 1. Fetch real store context
  const storeContext = await fetchShopifyStoreContext();
  const systemPrompt = buildSystemPrompt(storeContext);

  // 2. Format conversation history
  const validHistory = Array.isArray(history) ? history.slice(-8) : [];
  const contents = [];

  for (const msg of validHistory) {
    const text = typeof msg.content === "string" ? msg.content : msg.text;
    if (!text || typeof text !== "string") continue;
    const role = msg.role === "assistant" || msg.role === "model" ? "model" : "user";
    contents.push({
      role,
      parts: [{ text: text.slice(0, 1000) }],
    });
  }

  // Append latest user message
  contents.push({
    role: "user",
    parts: [{ text: cleanMessage }],
  });

  // Ensure conversation alternates properly if necessary (Gemini requirement: starts with user)
  const sanitizedContents = [];
  for (let i = 0; i < contents.length; i++) {
    if (sanitizedContents.length === 0 && contents[i].role !== "user") {
      continue;
    }
    const last = sanitizedContents[sanitizedContents.length - 1];
    if (last && last.role === contents[i].role) {
      last.parts[0].text += "\n" + contents[i].parts[0].text;
    } else {
      sanitizedContents.push(contents[i]);
    }
  }

  if (sanitizedContents.length === 0) {
    sanitizedContents.push({ role: "user", parts: [{ text: cleanMessage }] });
  }

  // 3. Call Google Gemini API
  const requestBody = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: sanitizedContents,
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 600,
    },
  };

  const primaryUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  let res = null;
  let primaryTimedOut = false;

  try {
    res = await fetch(primaryUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(GEMINI_PRIMARY_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      primaryTimedOut = true;
      console.warn(`[chat-service] Primary model ${model} timed out after ${GEMINI_PRIMARY_TIMEOUT_MS}ms. Attempting fallback...`);
    } else {
      console.warn(`[chat-service] Primary model ${model} request error: ${err.message}. Attempting fallback...`);
    }
  }

  // Fallback to gemini-3.1-flash-lite if the configured model failed or timed out
  if ((!res || !res.ok) && model !== "gemini-3.1-flash-lite") {
    console.warn(`[chat-service] Switching to fallback model gemini-3.1-flash-lite...`);
    const fallbackUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`;
    try {
      res = await fetch(fallbackUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(GEMINI_FALLBACK_TIMEOUT_MS),
      });
    } catch (fallbackErr) {
      if (fallbackErr.name === "TimeoutError" || fallbackErr.name === "AbortError") {
        throw new Error("TIMEOUT_ERROR: Our concierge took too long to formulate a response. Please try again.");
      }
      throw new Error(`AI_GATEWAY_ERROR: ${fallbackErr.message}`);
    }
  }

  if (!res || !res.ok) {
    if (primaryTimedOut) {
      throw new Error("TIMEOUT_ERROR: Concierge service timed out.");
    }
    const errorBody = await res?.text().catch(() => "");
    console.error("[chat-service] Gemini API failure:", res?.status, errorBody?.slice(0, 300));
    throw new Error(`AI_GATEWAY_ERROR: Status ${res?.status || "network_failure"}`);
  }

  const data = await res.json();
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

  if (!reply) {
    return {
      reply: "I apologize, but I could not formulate a response at this moment. How else may I assist you with our collection?",
    };
  }

  return { reply };
}
