// Admin panel e2e. Needs a real Supabase (local `supabase start` or a test project) in .env.local,
// built into the app (`npm run test:e2e`). Skips itself in sample-data mode.
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
test.skip(!url || !service, "Supabase env not set: admin e2e skipped");
test.describe.configure({ mode: "serial", timeout: 120_000 }); // shared DB state; real network round-trips

const run = crypto.randomUUID().slice(0, 8);
const ADMIN = { email: `e2e-admin-${run}@example.test`, password: `Adm!n-${run}-pass` };
const USER = { email: `e2e-user-${run}@example.test`, password: `Us3r-${run}-pass` };
// Next.js renders a hidden route announcer with role=alert; ignore it.
const alert = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');
const sb = () => createClient(url!, service!, { auth: { persistSession: false } });

test.beforeAll(async () => {
  const db = sb();
  const a = await db.auth.admin.createUser({ ...ADMIN, email_confirm: true });
  await db.from("admins").upsert({ user_id: a.data.user!.id, email: ADMIN.email });
  await db.auth.admin.createUser({ ...USER, email_confirm: true }); // valid login, not an admin
});

test.afterAll(async () => {
  const db = sb();
  await db.from("products").delete().like("slug", `e2e-${run}%`);
  await db.from("categories").delete().like("slug", `e2e-${run}%`);
  await db.from("brands").delete().like("slug", `e2e-${run}%`);
  await db.from("leads").delete().like("name", `E2E ${run}%`);
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) if (u.email?.includes(run)) await db.auth.admin.deleteUser(u.id);
});

/** shadcn Select: open the combobox, choose an option. */
async function pick(page: Page, label: string | RegExp, option: string, scope?: ReturnType<Page["locator"]>) {
  await (scope ?? page).getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function signOut(page: Page) {
  const menu = page.getByRole("complementary").getByRole("button").filter({ hasText: "@" });
  await menu.click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL(/\/admin\/login/);
}

async function login(page: Page, who = ADMIN) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").first().fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // wait for the outcome: left the login page, or an error is shown
  await page.waitForFunction(
    () => !location.pathname.startsWith("/admin/login") || document.querySelector('[role="alert"]:not(#__next-route-announcer__)'),
  );
}

test("signed-out visitor is sent to login, then back where they were", async ({ page }) => {
  await page.goto("/admin/leads");
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fleads/);
  await page.getByLabel("Email").first().fill(ADMIN.email);
  await page.getByLabel("Password").fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/leads$/);
  await expect(page.getByRole("heading", { name: "Leads" })).toBeVisible();
});

test("wrong password and non-admin accounts are rejected", async ({ page }) => {
  await login(page, { email: ADMIN.email, password: "wrong-password" });
  await expect(alert(page)).toContainText("Wrong email or password");
  await login(page, USER);
  await expect(alert(page)).toContainText("does not have admin access");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("anon key cannot read leads or write products directly (RLS)", async () => {
  const anon = createClient(url!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data: leads } = await anon.from("leads").select("id").limit(1);
  expect(leads ?? []).toHaveLength(0);
  const { error } = await anon.from("products").insert({ slug: `e2e-${run}-hack`, name: "x", category_id: 1 });
  expect(error).not.toBeNull();
});

test("category + brand + product CRUD shows on the public site", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await login(page);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  // category
  await page.goto("/admin/categories");
  await page.getByText("+ New category").click();
  await page.getByLabel("Name", { exact: true }).fill(`E2E ${run} Servers`);
  await page.getByLabel("URL slug").fill(`e2e-${run}-servers`);
  await page.getByLabel("Landing page text (SEO)").fill("Rack servers for offices.");
  await page.getByRole("button", { name: "Create category" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  // duplicate slug -> friendly error, typed values kept
  await page.getByText("+ New category").click();
  await page.getByLabel("Name", { exact: true }).fill("Dup");
  await page.getByLabel("URL slug").fill(`e2e-${run}-servers`);
  await page.getByRole("button", { name: "Create category" }).click();
  await expect(page.getByText("This slug is already used")).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Dup");

  // brand
  await page.goto("/admin/brands");
  await page.getByLabel("Name", { exact: true }).fill(`E2E ${run} Brand`);
  await page.getByLabel("URL slug").fill(`e2e-${run}-brand`);
  await page.getByRole("button", { name: "Create brand" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");

  // product: validation keeps values
  await page.goto("/admin/products/new");
  await page.getByLabel("Product name").fill(`E2E ${run} PowerEdge R250`);
  await page.getByRole("button", { name: "Create product" }).click(); // no category chosen
  await expect(page.getByText("Choose a category.")).toBeVisible();
  await expect(page.getByLabel("Product name")).toHaveValue(`E2E ${run} PowerEdge R250`);

  await page.getByLabel("URL slug").fill(`e2e-${run}-r250`);
  await page.getByLabel("SKU / model").fill("R250-XE");
  await pick(page, "Category", `E2E ${run} Servers`);
  await pick(page, "Brand", `E2E ${run} Brand`);
  await page.getByLabel("Short description").fill("1U rack server, Xeon E-2314");
  await page.getByLabel("Spec 1 name").fill("CPU");
  await page.getByLabel("Spec 1 value").fill("Xeon E-2314");
  await page.getByRole("button", { name: "+ Add spec" }).click();
  await page.getByLabel("Spec 2 name").fill("RAM");
  await page.getByLabel("Spec 2 value").fill("16GB ECC");
  await page.getByLabel("Image URL").fill("https://res.cloudinary.com/demo/image/upload/sample.jpg");
  await page.getByRole("button", { name: "Add URL" }).click();
  // real upload to Supabase Storage (1x1 PNG)
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("Upload images").setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("img", { name: "Image 2" })).toHaveAttribute("src", /\/storage\/v1\/object\/public\/product-images\/products\//);
  await page.getByRole("checkbox", { name: "Featured on home page" }).check();
  await page.getByRole("button", { name: "Create product" }).click();
  await expect(page).toHaveURL(/\/admin\/products\/\d+\?saved=1/);
  await expect(page.getByRole("status")).toHaveText("Saved.");

  // public product page reflects it immediately (cache tag updated)
  await page.goto(`/products/e2e-${run}-r250`);
  await expect(page.getByRole("heading", { level: 1, name: `E2E ${run} PowerEdge R250` })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "RAM" })).toBeVisible();
  await page.goto(`/category/e2e-${run}-servers`);
  await expect(page.getByText("Rack servers for offices.")).toBeVisible();
  await expect(page.getByRole("link", { name: `E2E ${run} PowerEdge R250` }).first()).toBeVisible();

  // edit name
  await page.goto("/admin/products?q=" + run);
  await page.getByRole("link", { name: `E2E ${run} PowerEdge R250` }).click();
  await page.getByLabel("Product name").fill(`E2E ${run} PowerEdge R250 v2`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await page.goto(`/products/e2e-${run}-r250`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`E2E ${run} PowerEdge R250 v2`);

  // hide via list toggle -> public 404
  await page.goto("/admin/products?q=" + run);
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST"),
    page.getByRole("button", { name: /PowerEdge R250 v2: Visible/ }).click(),
  ]);
  await expect(page.getByRole("button", { name: /PowerEdge R250 v2: Hidden/ })).toBeVisible();
  expect((await page.goto(`/products/e2e-${run}-r250`))?.status()).toBe(404);

  // category with products can't be deleted
  await page.goto("/admin/categories");
  await page.getByRole("row", { name: new RegExp(`E2E ${run} Servers`) }).getByRole("button", { name: "Delete" }).click();
  await expect(alert(page)).toContainText("still used by products");

  // delete product, then category
  await page.goto("/admin/products?q=" + run);
  await page.getByRole("link", { name: /PowerEdge R250 v2/ }).click();
  await page.getByRole("button", { name: "Delete product" }).click();
  await expect(page).toHaveURL(/\/admin\/products\?deleted=1/);
  await page.goto("/admin/categories");
  await page.getByRole("row", { name: new RegExp(`E2E ${run} Servers`) }).getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("status")).toHaveText("Deleted.");
});

test("public lead lands in admin: status, notes, CSV export", async ({ page }) => {
  await page.route("https://wa.me/**", (r) => r.fulfill({ body: "stub" }));
  await page.goto("/products/dell-latitude-5440-i5-1345u-16gb-512gb-ssd");
  await page.getByRole("button", { name: "Get Latest Price & Discount" }).click();
  await page.getByLabel("Your name").fill(`E2E ${run} Buyer`);
  await page.getByLabel("Phone / WhatsApp number").fill("03001234567");
  await page.getByLabel("Quantity").fill("7");
  await page.getByRole("button", { name: "Get price on WhatsApp" }).click();
  await page.waitForURL(/wa\.me/);
  expect(new URL(page.url()).searchParams.get("text")).toMatch(/Ref: [0-9A-F]{8}/);

  await login(page);
  await page.goto(`/admin/leads?q=${run}`);
  const row = page.getByRole("row", { name: new RegExp(`E2E ${run} Buyer`) });
  await expect(row).toContainText("Dell Latitude 5440");
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST"),
    pick(page, /Status for/, "Contacted", row),
  ]);
  await page.goto(`/admin/leads?status=contacted&q=${run}`);
  await expect(page.getByRole("row", { name: new RegExp(`E2E ${run} Buyer`) })).toBeVisible();

  await page.getByRole("link", { name: "Open" }).first().click();
  await page.waitForURL(/\/admin\/leads\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: new RegExp(`Lead: E2E ${run} Buyer`) })).toBeVisible();
  await pick(page, "Status", "Quoted", page.getByRole("main"));
  await page.getByLabel("Internal notes").fill("Quoted 7 units, follow up Friday");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await expect(page.getByRole("link", { name: "Reply on WhatsApp" })).toHaveAttribute("href", /wa\.me\/923001234567\?text=/);

  const res = await page.request.get(`/admin/leads/export?q=${run}`);
  expect(res.headers()["content-type"]).toContain("text/csv");
  const csv = await res.text();
  expect(csv).toContain(`E2E ${run} Buyer`);
  expect(csv).toContain("Quoted 7 units");

  // export requires auth
  const anon = await page.context().browser()!.newContext();
  const r2 = await anon.request.get(`${new URL(page.url()).origin}/admin/leads/export`, { maxRedirects: 0 });
  expect([302, 303, 307]).toContain(r2.status());
  await anon.close();
});

test("team: add admin, they can log in, can't remove yourself; change password; sign out", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await login(page);
  await page.goto("/admin/team");
  const second = { email: `e2e-second-${run}@example.test`, password: `Sec0nd-${run}` };
  await page.getByLabel("Email").fill(second.email);
  await page.getByLabel("Temporary password").fill(second.password);
  await page.getByLabel("Confirm password").fill(second.password);
  await page.getByRole("button", { name: "Add admin" }).click();
  await expect(page.getByRole("status")).toContainText("created");
  await expect(page.getByRole("row", { name: new RegExp(ADMIN.email) }).getByRole("button", { name: "Remove" })).toHaveCount(0);

  // new admin signs in and changes password
  await signOut(page);
  await login(page, second);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.goto("/admin/account");
  await page.getByLabel("New password", { exact: true }).fill("short");
  await page.getByLabel("Confirm new password").fill("short");
  await page.getByRole("button", { name: "Update password" }).click();
  // browser enforces minLength before submit (server check is unit-tested)
  expect(await page.getByLabel("New password", { exact: true }).evaluate((el: HTMLInputElement) => el.validity.tooShort)).toBe(true);
  await page.getByLabel("New password", { exact: true }).fill(`${second.password}-new`);
  await page.getByLabel("Confirm new password").fill(`${second.password}-new`);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("status")).toHaveText("Password updated.");
  await signOut(page);
  await login(page, { email: second.email, password: `${second.password}-new` });
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  // first admin removes the second
  await signOut(page);
  await login(page);
  await page.goto("/admin/team");
  await page.getByRole("row", { name: new RegExp(second.email) }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("status")).toHaveText("Deleted.");
  await signOut(page);
  await login(page, { email: second.email, password: `${second.password}-new` });
  await expect(alert(page)).toContainText("does not have admin access");
});

test("forgot password always gives the same answer", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByText("Forgot password?").click();
  await page.getByLabel("Account email").fill(`nobody-${run}@example.test`);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If that email has an account");
});
