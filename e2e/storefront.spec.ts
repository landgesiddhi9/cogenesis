import { test, expect, type Page } from "@playwright/test";

/**
 * Critical storefront journeys. Runs on the desktop, windows-laptop and mobile
 * projects (see playwright.config.ts). Uses the live Shopify catalogue, so the
 * store must have at least one product in stock.
 */

const STATIC_ROUTES = [
  "/",
  "/men/view-all",
  "/men/best-sellers",
  "/new-arrivals",
  "/cart",
  "/wishlist",
  "/search",
  "/about",
  "/privacy-policy",
  "/refund-policy",
  "/shipping-policy",
  "/terms-and-conditions",
  "/faqs",
  "/contact",
  "/launching-soon",
  "/women",
  "/login",
  "/fabric-and-care-guide",
  "/purchases",
  "/returns",
];

/** Collects uncaught errors and console.error calls for the page. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    // Media streaming in the Vite dev server can abort mid-download; not an app bug.
    if (/ERR_CONTENT_LENGTH_MISMATCH|ERR_ABORTED/.test(msg.text())) return;
    errors.push(`console: ${msg.text()}`);
  });
  return errors;
}

/** Visible "Shopping bag" button in the navbar (desktop and mobile have separate ones). */
const bagButton = (page: Page) =>
  page.getByRole("button", { name: "Shopping bag" }).filter({ visible: true }).first();

/** Opens the first product from the shop page and returns its URL. */
async function openFirstProduct(page: Page): Promise<string> {
  await page.goto("/men/view-all");
  // Product cards navigate on click (they are not <a> links).
  const firstCard = page.locator(".product-gallery-frame").first();
  await expect(firstCard).toBeVisible();
  await firstCard.click();
  await expect(page).toHaveURL(/\/products\//);
  await expect(page.getByRole("button", { name: "Add to Cart" })).toBeVisible();
  return page.url();
}

/** Clicks the first enabled size button on the product page. */
async function pickFirstSize(page: Page) {
  for (const size of ["XS", "S", "M", "L", "XL", "XXL"]) {
    const btn = page.getByRole("button", { name: size, exact: true }).first();
    if ((await btn.count()) && (await btn.isEnabled())) {
      await btn.click();
      return size;
    }
  }
  throw new Error("No size button available on this product");
}

test.describe("Pages", () => {
  for (const route of STATIC_ROUTES) {
    test(`${route} loads without errors or sideways overflow`, async ({ page }) => {
      const errors = trackErrors(page);
      const response = await page.goto(route);
      expect(response?.ok()).toBeTruthy();
      await page.waitForLoadState("networkidle");

      // Nothing should stick out past the right edge of the screen.
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, "page is wider than the screen").toBeLessThanOrEqual(1);

      expect(errors, errors.join("\n")).toEqual([]);
    });
  }

  test("unknown URLs show a not-found page", async ({ page }) => {
    await page.goto("/this/does/not/exist");
    await expect(page.getByRole("heading", { name: "Page Not Found" })).toBeVisible();
    await expect(page).toHaveTitle(/Page not found/);
  });

  test("missing product shows a not-found message", async ({ page }) => {
    await page.goto("/products/qa-this-product-does-not-exist");
    await expect(page.getByText("Product not found")).toBeVisible();
  });

  test("missing collection shows a not-found message", async ({ page }) => {
    await page.goto("/collections/qa-this-collection-does-not-exist");
    await expect(page.getByText("Collection not found")).toBeVisible();
  });

  test("footer About Us link opens the About page", async ({ page }) => {
    await page.goto("/");
    await page.locator('footer a[href="/about"]').filter({ visible: true }).first().click();
    await expect(page.getByRole("heading", { name: "About COGENESIS" })).toBeVisible();
  });
});

test.describe("Filters", () => {
  const productCount = async (page: Page) => {
    const text = await page.getByText(/^Products \(\d+\)/).textContent();
    return Number(text?.match(/\((\d+)\)/)?.[1]);
  };

  const openPanel = async (page: Page) => {
    await page.getByRole("button", { name: /^Filters?( \(\d+\))?$/ }).first().click();
    return page.getByRole("dialog", { name: "Filters" });
  };

  test("collection filters narrow the list, combine, and Clear All restores it", async ({ page }) => {
    await page.goto("/collections/shirts");
    await expect(page.getByText(/^Products \(\d+\)/)).toBeVisible();
    const total = await productCount(page);
    expect(total).toBeGreaterThan(1);

    // One material
    let panel = await openPanel(page);
    await panel.getByRole("button", { name: /^Material/ }).click();
    await panel.getByRole("checkbox", { name: "Linen", exact: true }).check();
    await panel.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByRole("button", { name: "Filters (1)" })).toBeVisible();
    const linen = await productCount(page);
    expect(linen).toBeGreaterThan(0);
    expect(linen).toBeLessThan(total);

    // Add a colour on top: never more than before, and the panel remembers the
    // material (sections stay expanded between openings).
    panel = await openPanel(page);
    await expect(panel.getByRole("checkbox", { name: "Linen", exact: true })).toBeChecked();
    await panel.getByRole("button", { name: /^Color/ }).click();
    await panel.getByRole("button", { name: "Black", exact: true }).click();
    await panel.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByRole("button", { name: "Filters (2)" })).toBeVisible();
    expect(await productCount(page)).toBeLessThanOrEqual(linen);

    panel = await openPanel(page);
    await panel.getByRole("button", { name: "Clear All" }).click();
    await expect(page.getByRole("button", { name: "Filters", exact: true })).toBeVisible();
    expect(await productCount(page)).toBe(total);
  });

  test("price filter narrows the list", async ({ page }) => {
    await page.goto("/collections/shirts");
    await expect(page.getByText(/^Products \(\d+\)/)).toBeVisible();
    const total = await productCount(page);

    const panel = await openPanel(page);
    await panel.getByRole("button", { name: /^Price Range/ }).click();
    const max = panel.getByRole("slider", { name: "Maximum price" });
    const lowest = await max.getAttribute("min");
    await max.fill(String(Number(lowest) + 100));
    await panel.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByRole("button", { name: "Filters (1)" })).toBeVisible();
    expect(await productCount(page)).toBeLessThan(total);
  });

  test("View All filters by material", async ({ page }) => {
    await page.goto("/men/view-all");
    const cards = page.locator(".product-gallery-frame");
    await expect(cards.first()).toBeVisible();
    const total = await cards.count();

    const panel = await openPanel(page);
    await panel.getByRole("button", { name: /^Material/ }).click();
    await panel.getByRole("checkbox", { name: "Linen", exact: true }).check();
    await panel.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByRole("button", { name: "Filter (1)" })).toBeVisible();
    const filtered = await cards.count();
    expect(filtered).toBeGreaterThan(0);
    expect(filtered).toBeLessThan(total);
  });
});

test.describe("Accounts and orders", () => {
  test("signed-out visitors never see sample orders", async ({ page }) => {
    await page.goto("/purchases");
    await expect(page.getByText("Sign in to see your orders", { exact: false })).toBeVisible();
    await expect(page.getByText(/COG-\d{4}/)).toHaveCount(0);
  });

  test("returns page shows no sample returns", async ({ page }) => {
    await page.goto("/returns");
    await expect(page.getByText("No returns yet", { exact: false })).toBeVisible();
  });

  test("/account sends signed-out visitors to sign in", async ({ page }) => {
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("sign-in panel offers email code, create account and Google (no password)", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("tab", { name: "Sign in" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByLabel("Email address")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send sign-in code" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByText(/forgot password/i)).toHaveCount(0);

    await page.getByRole("button", { name: "Send sign-in code" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();

    await page.getByRole("tab", { name: "Create account" }).click();
    await expect(page.getByLabel("First name")).toBeVisible();
    await page.getByLabel("Email address").fill("someone@example.com");
    await page.locator("form").getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter your first name.")).toBeVisible();
  });

  test("Send sign-in code goes to Shopify's sign-in page with the email filled in", async ({ page }) => {
    // Stop at Shopify's page instead of actually signing in.
    let shopifyUrl = "";
    await page.route(/\/oauth\/authorize/, async (route) => {
      shopifyUrl = route.request().url();
      await route.fulfill({ body: "stopped by test" });
    });
    const consoleErrors: string[] = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
    await page.goto("/login");
    await page.getByLabel("Email address").fill("someone@example.com");
    await page.getByRole("button", { name: "Send sign-in code" }).click();

    // Wait for either the redirect or the "unavailable" message.
    const alert = page.getByRole("alert");
    await expect
      .poll(async () => shopifyUrl || ((await alert.count()) ? "alert" : ""), { timeout: 15_000 })
      .not.toBe("");
    if (!shopifyUrl) {
      await expect(alert).toHaveText(/unavailable/i);
      test.skip(
        consoleErrors.some((e) => e.includes("VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID")),
        "Customer sign-in not configured here (VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID missing)",
      );
    }
    expect(shopifyUrl).toMatch(/^https:\/\//);
    expect(new URL(shopifyUrl).searchParams.get("login_hint")).toBe("someone@example.com");
    expect(shopifyUrl).toContain("client_id=");
    expect(shopifyUrl).toContain("code_challenge=");
  });

  test("old browser-only accounts and sessions are ignored and deleted", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.setItem(
        "cogenesis_users",
        JSON.stringify([{ email: "a@b.com", password: "Secret123", firstName: "A", lastName: "B" }]),
      );
      localStorage.setItem(
        "cogenesis_session",
        JSON.stringify({ name: "Fake", email: "a@b.com", provider: "mock" }),
      );
    });
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login$/);
    const stored = await page.evaluate(() => ({
      users: localStorage.getItem("cogenesis_users"),
      session: localStorage.getItem("cogenesis_session"),
    }));
    expect(stored.users).toBeNull();
    expect(stored.session).toBeNull();
  });

  test("login callback without a code shows an error, not a crash", async ({ page }) => {
    await page.goto("/account/authorize");
    await expect(page.getByText(/missing the authorization code/i)).toBeVisible();
  });
});

test.describe("Bag", () => {
  test.beforeEach(async ({ page }) => {
    // Start every bag test with an empty bag.
    await page.goto("/");
    await page.evaluate(() => localStorage.removeItem("shopifyCartId"));
  });

  test("Add to Cart asks for a size first", async ({ page }) => {
    await openFirstProduct(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Please select a size")).toBeVisible();
  });

  test("add, increase, decrease and remove an item", async ({ page }) => {
    await openFirstProduct(page);
    await pickFirstSize(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Added to bag")).toBeVisible();
    await expect(bagButton(page)).toContainText("1");

    await page.goto("/cart");
    await expect(page.getByText(/SHOPPING BAG \(1\)/i)).toBeVisible();

    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByText(/SHOPPING BAG \(2\)/i)).toBeVisible();

    await page.getByRole("button", { name: "Decrease quantity" }).click();
    await expect(page.getByText(/SHOPPING BAG \(1\)/i)).toBeVisible();

    await page.getByRole("button", { name: "Decrease quantity" }).click();
    await expect(page.getByText(/your shopping bag is empty/i)).toBeVisible();
  });

  test("bag survives a reload", async ({ page }) => {
    await openFirstProduct(page);
    await pickFirstSize(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Added to bag")).toBeVisible();

    await page.reload();
    await expect(bagButton(page)).toContainText("1");
  });

  test("a rejected add keeps the existing bag (regression)", async ({ page }) => {
    await openFirstProduct(page);
    await pickFirstSize(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Added to bag")).toBeVisible();
    const cartBefore = await page.evaluate(() => localStorage.getItem("shopifyCartId"));

    // Make Shopify reject the next add, as it does when stock runs out.
    await page.route("**/api/*/graphql.json", async (route) => {
      const body = route.request().postData() ?? "";
      if (!body.includes("mutation cartLinesAdd")) return route.continue();
      await route.fulfill({
        json: {
          data: {
            cartLinesAdd: {
              cart: null,
              userErrors: [{ field: ["lines"], message: "Not enough stock." }],
            },
          },
        },
      });
    });

    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Not enough stock.")).toBeVisible();
    const cartAfter = await page.evaluate(() => localStorage.getItem("shopifyCartId"));
    expect(cartAfter).toBe(cartBefore);
    await expect(bagButton(page)).toContainText("1");
  });

  test("an expired bag is replaced with a new one", async ({ page }) => {
    await page.evaluate(() =>
      localStorage.setItem("shopifyCartId", "gid://shopify/Cart/qa-expired?key=qa"),
    );
    await openFirstProduct(page);
    await pickFirstSize(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Added to bag")).toBeVisible();
    const cartId = await page.evaluate(() => localStorage.getItem("shopifyCartId"));
    expect(cartId).not.toContain("qa-expired");
  });

  test("Checkout button links to Shopify checkout", async ({ page }) => {
    await openFirstProduct(page);
    await pickFirstSize(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Added to bag")).toBeVisible();

    await page.goto("/cart");
    const checkout = page.getByRole("button", { name: /checkout/i });
    await expect(checkout).toBeEnabled();
    // Don't leave the site: just confirm the click navigates to a checkout URL.
    const [request] = await Promise.all([
      page.waitForRequest((r) => r.isNavigationRequest() && /checkout|\/cart\/c\//.test(r.url())),
      checkout.click(),
    ]);
    expect(request.url()).toMatch(/^https:\/\//);
  });

  test("Buy Now checks out only that item and leaves the bag alone", async ({ page }) => {
    await openFirstProduct(page);
    await pickFirstSize(page);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await expect(page.getByText("Added to bag")).toBeVisible();
    const bagCartId = await page.evaluate(() => localStorage.getItem("shopifyCartId"));

    // Watch the cart Shopify creates for Buy Now, and stop before leaving the site.
    let created: { id: string; lines: { edges: unknown[] } } | undefined;
    await page.route("**/api/*/graphql.json", async (route) => {
      if (!(route.request().postData() ?? "").includes("cartCreate")) return route.continue();
      const response = await route.fetch();
      const json = await response.json();
      created = json.data.cartCreate.cart;
      await route.fulfill({ response, json });
    });
    const [request] = await Promise.all([
      page.waitForRequest((r) => r.isNavigationRequest() && /checkout|\/cart\/c\//.test(r.url())),
      page.getByRole("button", { name: "Buy Now" }).click(),
    ]);
    expect(request.url()).toMatch(/^https:\/\//);

    expect(created).toBeDefined();
    expect(created!.id).not.toBe(bagCartId);
    expect(created!.lines.edges).toHaveLength(1);
    await page.unrouteAll({ behavior: "ignoreErrors" });

    // The shopper's own bag is unchanged.
    await page.goto("/cart");
    await expect(page.getByText(/SHOPPING BAG \(1\)/i)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("shopifyCartId"))).toBe(bagCartId);
  });
});

test.describe("Newsletter (no real signups)", () => {
  test("rejects an invalid email in the browser", async ({ page }) => {
    await page.goto("/");
    const input = page.getByPlaceholder("Email address").filter({ visible: true }).first();
    await input.fill("not-an-email");
    await input.press("Enter");
    await expect(page.getByText("Please enter a valid email address.").filter({ visible: true }).first()).toBeVisible();
  });
});

test.describe("Chat assistant (no AI calls)", () => {
  test("shows the server's rate-limit message", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 429,
        json: { error: "You have reached the messaging limit (10 requests per minute)." },
      }),
    );
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Assistant" }).click();
    const box = page.getByPlaceholder(/Ask anything/i);
    await box.fill("Hello");
    await box.press("Enter");
    await expect(page.getByText(/messaging limit/i)).toBeVisible();
  });

  test("does not render javascript: links from replies", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({ json: { reply: "Try [this](javascript:alert(1)) or [shirts](/collections/shirts)." } }),
    );
    await page.goto("/");
    await page.getByRole("button", { name: "Open AI Assistant" }).click();
    const box = page.getByPlaceholder(/Ask anything/i);
    await box.fill("Hello");
    await box.press("Enter");
    await expect(page.getByRole("link", { name: "shirts" })).toHaveAttribute("href", "/collections/shirts");
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
  });
});
