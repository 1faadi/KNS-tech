import { expect, test, type Page } from "@playwright/test";

const jsonLd = async (page: Page, type: string) => {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.map((b) => JSON.parse(b)).find((d) => d["@type"] === type);
};

test.describe("catalogue", () => {
  test("home shows categories, featured products, no prices", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /Laptops/ }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Featured products" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/\bRs\.?\s?\d|PKR\s?\d/);
    expect(await jsonLd(page, "WebSite")).toBeTruthy();
    expect(await jsonLd(page, "Organization")).toBeTruthy();
  });

  test("home brand grid: logos load and link to the brand page", async ({ page }) => {
    await page.goto("/");
    const grid = page.getByRole("region", { name: "Our trusted brands" });
    await grid.scrollIntoViewIfNeeded();
    await expect(grid.getByRole("link", { name: "Dell" })).toHaveAttribute("href", "/brands/dell");
    const logos = grid.getByRole("img");
    expect(await logos.count()).toBeGreaterThan(15); // brands added later may have no logo file
    for (const img of await logos.all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    }
  });

  test("multi-word search finds product, nonsense shows empty state", async ({ page }) => {
    await page.goto("/products?q=dell%205440");
    await expect(page.getByText(/^\d+ products? for/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Dell Latitude 5440" }).first()).toBeVisible();

    await page.goto("/products?q=zzqqxx");
    await expect(page.getByText("No products found.")).toBeVisible();
    await expect(page.locator("main").getByRole("button", { name: "Request a quote" })).toBeVisible();
  });

  test("LIKE wildcards in search are stripped, not match-all errors", async ({ page }) => {
    const res = await page.goto("/products?q=%25");
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/^\d+ products/)).toBeVisible();
  });

  test("category landing + brand filter auto-submits", async ({ page }) => {
    await page.goto("/category/networking");
    await expect(page).toHaveTitle(/Networking Supplier in Pakistan/);
    await expect(page.getByText(/^\d+ products?$/)).toBeVisible();
    await page.getByRole("combobox", { name: "Brand" }).click();
    await page.getByRole("option", { name: "D-Link", exact: true }).click();
    await expect(page).toHaveURL(/\/category\/networking\?.*brand=d-link/);
    await expect(page.getByText(/^\d+ products?$/)).toBeVisible();
    await expect(page.getByRole("link", { name: "D-Link DGS-1016D" })).toBeVisible();
  });

  test("bad page param falls back to page 1", async ({ page }) => {
    const res = await page.goto("/products?page=-5");
    expect(res?.status()).toBe(200);
    await expect(page.getByText(/^\d+ products$/)).toBeVisible();
  });

  test("product page SEO: title, canonical, Product + Breadcrumb JSON-LD", async ({ page }) => {
    await page.goto("/products/tp-link-jetstream-tl-sg3428-network-switch");
    await expect(page).toHaveTitle(/TP-Link JetStream TL-SG3428 .*Price in Pakistan/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/products\/tp-link-jetstream-tl-sg3428-network-switch$/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /latest .* price/);
    const product = await jsonLd(page, "Product");
    expect(product).toMatchObject({ name: "TP-Link JetStream TL-SG3428", brand: { name: "TP-Link" }, sku: "TL-SG3428" });
    expect(product.image.length).toBeGreaterThan(0);
    expect(product.offers).toBeUndefined();
    expect((await jsonLd(page, "BreadcrumbList")).itemListElement).toHaveLength(4);
    await expect(page.getByRole("rowheader", { name: "Switch type" })).toBeVisible();
  });

  test("unknown product returns 404 page", async ({ page }) => {
    const res = await page.goto("/products/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("unknown category shows not-found and is noindex", async ({ page }) => {
    // listing routes stream (search params), so first hit may be 200 + noindex; later hits are a cached 404
    await page.goto("/category/nope");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    expect(await page.locator('meta[name="robots"][content*="noindex"]').count()).toBeGreaterThan(0);
    await expect(page.locator('meta[name="robots"][content*="index, follow"]')).toHaveCount(0);
  });

  test("sitemap + robots", async ({ request }) => {
    const sm = await (await request.get("/sitemap.xml")).text();
    expect(sm).toContain("/products/dell-latitude-5440-i5-1345u-16gb-512gb-ssd");
    expect(sm).toContain("/category/networking");
    expect(sm).toContain("/brands/tp-link");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toMatch(/Sitemap: .*\/sitemap.xml/);
  });

  test("revalidate endpoint rejects missing/wrong secret", async ({ request }) => {
    expect((await request.post("/api/revalidate")).status()).toBe(401);
    expect((await request.post("/api/revalidate", { headers: { authorization: "Bearer wrong" } })).status()).toBe(401);
  });
});

test.describe("search", () => {
  test("header search suggests products (brand + category + plural), Enter shows all results", async ({ page }) => {
    await page.goto("/contact");
    await page.getByRole("button", { name: "Open search" }).click();
    const box = page.getByRole("dialog").getByRole("combobox", { name: "Search products" });
    await expect(box).toBeFocused();
    await box.fill("dell laptops");
    const list = page.getByRole("listbox", { name: "Search suggestions" });
    await expect(list).toBeVisible();
    await expect(list.getByRole("option").first()).toContainText(/Dell/);
    await expect(page.getByRole("button", { name: /See all \d+ results? for/ })).toBeVisible();
    await box.press("Enter");
    await expect(page).toHaveURL(/\/products\?q=dell(\+|%20)laptops/, { timeout: 15_000 });
    await expect(page.getByText(/^\d+ products? for/)).toBeVisible({ timeout: 15_000 });
  });

  test("arrow keys + Enter open a suggested product", async ({ page }) => {
    await page.goto("/");
    const box = page.getByRole("combobox", { name: "Search products" }).filter({ visible: true }).first();
    await box.fill("switch");
    await expect(page.getByRole("listbox", { name: "Search suggestions" }).getByRole("option").first()).toBeVisible();
    await expect(box).toHaveAttribute("aria-expanded", "true");
    await box.press("ArrowDown");
    await expect(box).toHaveAttribute("aria-activedescendant", /-0$/);
    await box.press("Enter");
    await expect(page).toHaveURL(/\/products\/[a-z0-9-]+$/, { timeout: 15_000 });
  });
});

test.describe("product page", () => {
  test("long description is clamped with See more / See less", async ({ page }) => {
    await page.goto("/products/tp-link-jetstream-tl-sg3428-network-switch");
    const more = page.getByRole("button", { name: "See more" });
    await expect(more).toBeVisible();
    await more.click();
    await expect(page.getByRole("button", { name: "See less" })).toHaveAttribute("aria-expanded", "true");
  });

  test("thumbnails switch the main image", async ({ page }) => {
    await page.goto("/products/tp-link-jetstream-tl-sg3428-network-switch");
    await page.getByRole("button", { name: /Show image 2 of/ }).click();
    await expect(page.getByRole("button", { name: /Show image 2 of/ })).toHaveAttribute("aria-current", "true");
  });
});

test.describe("price request -> WhatsApp", () => {
  test.beforeEach(async ({ page }) => {
    // never actually leave to wa.me
    await page.route("https://wa.me/**", (r) => r.fulfill({ contentType: "text/html", body: "<h1>wa stub</h1>" }));
  });

  const openDialog = async (page: Page) => {
    await page.goto("/products/dell-latitude-5440-i5-1345u-16gb-512gb-ssd");
    await page.getByRole("button", { name: "Get Latest Price & Discount" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    return dialog;
  };
  const submit = (scope: Page | ReturnType<Page["getByRole"]>) =>
    scope.getByRole("button", { name: "Get price on WhatsApp" }).click();

  test("valid submission redirects to WhatsApp with full details", async ({ page }) => {
    const dialog = await openDialog(page);
    await expect(dialog.getByLabel("Your name")).toBeFocused();
    await dialog.getByLabel("Your name").fill("Ali Khan");
    await dialog.getByLabel("Phone / WhatsApp number").fill("0300 1234567");
    await dialog.getByLabel("Quantity").fill("10");
    await dialog.getByLabel("Details (optional)").fill("Deliver to Karachi");
    await submit(dialog);

    await page.waitForURL(/wa\.me/);
    const url = new URL(page.url());
    expect(url.pathname).toBe(`/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "923271488331"}`);
    const text = url.searchParams.get("text")!;
    for (const s of ["Dell Latitude 5440", "Quantity: 10", "Name: Ali Khan", "Phone: 03001234567", "Deliver to Karachi", "/products/dell-latitude-5440-i5-1345u-16gb-512gb-ssd"])
      expect(text).toContain(s);
  });

  test("native validation blocks empty submit", async ({ page }) => {
    const dialog = await openDialog(page);
    await submit(dialog);
    await expect(dialog).toBeVisible();
    expect(await dialog.getByLabel("Your name").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    expect(page.url()).not.toContain("wa.me");
  });

  test("server validation errors render and keep typed values", async ({ page }) => {
    const dialog = await openDialog(page);
    await dialog.locator("form:has(input[name=phone])").evaluate((f: HTMLFormElement) => (f.noValidate = true));
    await dialog.getByLabel("Your name").fill("Ali");
    await dialog.getByLabel("Phone / WhatsApp number").fill("123");
    await dialog.getByLabel("Quantity").fill("0");
    await submit(dialog);
    await expect(dialog.getByText("Enter a valid phone number")).toBeVisible();
    await expect(dialog.getByText("Quantity must be a whole number")).toBeVisible();
    await expect(dialog.getByLabel("Your name")).toHaveValue("Ali");
    expect(page.url()).not.toContain("wa.me");
  });

  test("Escape closes the dialog", async ({ page }) => {
    const dialog = await openDialog(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("price form opens empty every time (no previous data)", async ({ page }) => {
    const dialog = await openDialog(page);
    await dialog.getByLabel("Your name").fill("Sara");
    await dialog.getByLabel("Phone / WhatsApp number").fill("+92 321 7654321");
    await submit(dialog);
    await page.waitForURL(/wa\.me/);
    const again = await openDialog(page);
    await expect(again.getByLabel("Your name")).toHaveValue("");
    await expect(again.getByLabel("Phone / WhatsApp number")).toHaveValue("");
  });

  test("Get Price on a product card carries that product", async ({ page }) => {
    await page.goto("/category/networking");
    const card = page.locator("article", { hasText: "TP-Link TL-SG1016D" });
    await card.getByRole("button", { name: "Get Price" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("SKU: TL-SG1016D")).toBeVisible();
    await dialog.getByLabel("Your name").fill("Bilal");
    await dialog.getByLabel("Phone / WhatsApp number").fill("03111234567");
    await submit(dialog);
    await page.waitForURL(/wa\.me/);
    expect(new URL(page.url()).searchParams.get("text")).toContain("TP-Link TL-SG1016D");
  });

  test("honeypot submission does not carry details", async ({ page }) => {
    const dialog = await openDialog(page);
    await dialog.locator("input[name=website]").evaluate((el: HTMLInputElement) => (el.value = "spam.example"));
    await dialog.getByLabel("Your name").fill("Bot");
    await dialog.getByLabel("Phone / WhatsApp number").fill("03001234567");
    await submit(dialog);
    await page.waitForURL(/wa\.me/);
    expect(new URL(page.url()).searchParams.get("text")).toBeNull();
  });

  test("contact page general enquiry requires a message", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel("Your name").fill("Usman");
    await page.getByLabel("Phone / WhatsApp number").fill("03001234567");
    await submit(page);
    expect(await page.getByLabel("What do you need?").evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing)).toBe(true);
    await page.getByLabel("What do you need?").fill("20x office desktops");
    await submit(page);
    await page.waitForURL(/wa\.me/);
    const text = new URL(page.url()).searchParams.get("text")!;
    expect(text).toContain("price quote");
    expect(text).toContain("20x office desktops");
  });
});
