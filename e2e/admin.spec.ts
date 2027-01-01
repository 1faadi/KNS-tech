// Admin panel e2e. Needs a real Supabase (local `supabase start` or a test project) in .env.local,
// built into the app (`npm run test:e2e`). Skips itself in sample-data mode.
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Locator, type Page } from "@playwright/test";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
test.skip(!url || !service, "Supabase env not set: admin e2e skipped");
test.describe.configure({ mode: "serial", timeout: 150_000 }); // shared DB state; real network round-trips

const run = crypto.randomUUID().slice(0, 8);
const ADMIN = { email: `e2e-admin-${run}@example.test`, password: `Adm!n-${run}-pass` };
const USER = { email: `e2e-user-${run}@example.test`, password: `Us3r-${run}-pass` };
// Next.js renders a hidden route announcer with role=alert; ignore it.
const alert = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');
const toast = (page: Page, text: string | RegExp) => page.locator("[data-sonner-toast]").filter({ hasText: text });
/** Files no row points at any more by the time afterAll runs. */
const uploaded: string[] = [];
const sb = () => createClient(url!, service!, { auth: { persistSession: false } });

test.beforeAll(async () => {
  const db = sb();
  const a = await db.auth.admin.createUser({ ...ADMIN, email_confirm: true });
  await db.from("admins").upsert({ user_id: a.data.user!.id, email: ADMIN.email });
  await db.auth.admin.createUser({ ...USER, email_confirm: true }); // valid login, not an admin
});

test.afterAll(async () => {
  const db = sb();
  // uploaded files first, while the rows still name them
  const [{ data: ps }, { data: bs }] = await Promise.all([
    db.from("products").select("images").like("slug", `e2e-${run}%`),
    db.from("brands").select("logo_url").like("slug", `e2e-${run}%`),
  ]);
  const files = [...(ps ?? []).flatMap((p) => p.images as string[]), ...(bs ?? []).map((b) => b.logo_url as string | null), ...uploaded]
    .flatMap((u) => u?.split("/product-images/")[1] ?? []);
  if (files.length) await db.storage.from("product-images").remove(files);
  await db.from("products").delete().like("slug", `e2e-${run}%`);
  await db.from("categories").delete().like("slug", `e2e-${run}%`);
  await db.from("brands").delete().like("slug", `e2e-${run}%`);
  await db.from("leads").delete().like("name", `E2E ${run}%`);
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data?.users ?? []) if (u.email?.includes(run)) await db.auth.admin.deleteUser(u.id);
});

/** shadcn Select: open the combobox, choose an option. */
async function pick(page: Page, label: string | RegExp, option: string, scope?: Locator | Page) {
  await (scope ?? page).getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

/** Confirm modal (shadcn AlertDialog). */
async function confirm(page: Page, button = "Delete") {
  const dlg = page.getByRole("alertdialog");
  await expect(dlg).toBeVisible();
  await dlg.getByRole("button", { name: button, exact: true }).click();
}

async function signOut(page: Page) {
  await page.getByRole("complementary").getByRole("button").filter({ hasText: "@" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.waitForURL(/\/admin\/login/);
}

async function login(page: Page, who = ADMIN) {
  await page.goto("/admin/login");
  await page.getByLabel("Email address").fill(who.email);
  await page.getByLabel("Password", { exact: true }).fill(who.password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  // wait for the outcome: left the login page, or an error is shown
  await page.waitForFunction(
    () => !location.pathname.startsWith("/admin/login") || document.querySelector('[role="alert"]:not(#__next-route-announcer__)'),
    undefined,
    { timeout: 20_000 },
  );
}

test("login page: eye toggle, redirect back after sign-in", async ({ page }) => {
  await page.goto("/admin/leads");
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fleads/);
  await expect(page.getByRole("heading", { name: "Login to your account" })).toBeVisible();
  const pw = page.getByLabel("Password", { exact: true });
  await pw.fill("secret-123");
  await expect(pw).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(pw).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(pw).toHaveAttribute("type", "password");

  await page.getByLabel("Email address").fill(ADMIN.email);
  await pw.fill(ADMIN.password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/leads$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Leads" })).toBeVisible();
});

test("wrong password and non-admin accounts are rejected; empty fields show errors under fields", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByText("Enter your email.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();

  await login(page, { email: ADMIN.email, password: "wrong-password" });
  await expect(alert(page).first()).toContainText("Wrong email or password");
  await login(page, USER);
  await expect(alert(page).first()).toContainText("does not have admin access");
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

test("category + brand modals, product CRUD with view/delete, shows on the public site", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  // category via modal
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: "New category" }).click();
  let dlg = page.getByRole("dialog");
  await dlg.getByLabel("Name", { exact: true }).fill(`E2E ${run} Servers`);
  await dlg.getByLabel("URL slug").fill(`e2e-${run}-servers`);
  await dlg.getByLabel("Landing page text (SEO)").fill("Rack servers for offices.");
  await dlg.getByRole("button", { name: "Create category" }).click();
  await expect(toast(page, "Category created.")).toBeVisible();
  await expect(dlg).toBeHidden();
  await expect(page.getByRole("row", { name: new RegExp(`E2E ${run} Servers`) })).toBeVisible();
  // duplicate slug -> error under the field, typed values kept, modal stays open
  await page.getByRole("button", { name: "New category" }).click();
  dlg = page.getByRole("dialog");
  await dlg.getByLabel("Name", { exact: true }).fill("Dup");
  await dlg.getByLabel("URL slug").fill(`e2e-${run}-servers`);
  await dlg.getByRole("button", { name: "Create category" }).click();
  await expect(dlg.getByText("This slug is already used. Pick another.")).toBeVisible();
  await expect(dlg.getByLabel("Name", { exact: true })).toHaveValue("Dup");
  await dlg.getByRole("button", { name: "Cancel" }).click();

  // brand via modal
  await page.goto("/admin/brands");
  await page.getByRole("button", { name: "New brand" }).click();
  dlg = page.getByRole("dialog");
  await dlg.getByLabel("Name", { exact: true }).fill(`E2E ${run} Brand`);
  await dlg.getByLabel("URL slug").fill(`e2e-${run}-brand`);
  await dlg.getByRole("button", { name: "Create brand" }).click();
  await expect(toast(page, "Brand created.")).toBeVisible();

  // product: server validation errors render under fields, values kept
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
  await page.getByRole("button", { name: "Add spec" }).click();
  await page.getByLabel("Spec 2 name").fill("RAM");
  await page.getByLabel("Spec 2 value").fill("16GB ECC");

  // image link that isn't an image -> clear error; a real image link -> imported to our Cloudinary
  await page.getByLabel("Image URL").fill("https://example.com/");
  await page.getByRole("button", { name: "Add URL" }).click();
  await expect(page.getByText("isn't a direct image")).toBeVisible();
  await page.getByLabel("Image URL").fill("https://res.cloudinary.com/demo/image/upload/sample.jpg");
  await page.getByRole("button", { name: "Add URL" }).click();
  await expect(page.getByRole("img", { name: "Image 1" })).toHaveAttribute("src", /res\.cloudinary\.com\/ddqoczyyf\//);

  // real upload to Supabase Storage (1x1 PNG)
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("Upload images").setInputFiles({ name: "pixel.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("img", { name: "Image 2" })).toHaveAttribute("src", /\/storage\/v1\/object\/public\/product-images\/products\//);
  uploaded.push((await page.getByRole("img", { name: "Image 2" }).getAttribute("src"))!);
  await page.getByRole("checkbox", { name: "Featured on home page" }).check();
  await page.getByRole("button", { name: "Create product" }).click();
  // saved -> back to the table
  await expect(toast(page, "Product created.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/products$/);

  // public product page reflects it immediately (cache tag updated)
  await page.goto(`/products/e2e-${run}-r250`);
  await expect(page.getByRole("heading", { level: 1, name: `E2E ${run} PowerEdge R250` })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "RAM" })).toBeVisible();
  await page.goto(`/category/e2e-${run}-servers`);
  await expect(page.getByText("Rack servers for offices.")).toBeVisible();
  await expect(page.getByRole("link", { name: `E2E ${run} PowerEdge R250` }).first()).toBeVisible();

  // table actions: view link + edit
  await page.goto("/admin/products?q=" + run);
  await expect(page.getByRole("link", { name: `View E2E ${run} PowerEdge R250 on the website` })).toHaveAttribute("href", `/products/e2e-${run}-r250`);
  await page.getByRole("link", { name: `Edit E2E ${run} PowerEdge R250` }).click();
  await page.getByLabel("Product name").fill(`E2E ${run} PowerEdge R250 v2`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(toast(page, "Product updated.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await page.goto(`/products/e2e-${run}-r250`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`E2E ${run} PowerEdge R250 v2`);

  // hide via list toggle -> public 404; stays hidden after reload
  await page.goto("/admin/products?q=" + run);
  await page.getByRole("button", { name: /PowerEdge R250 v2: Visible/ }).click();
  await expect(page.getByRole("button", { name: /PowerEdge R250 v2: Hidden/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: /PowerEdge R250 v2: Hidden/ })).toBeVisible();
  expect((await page.goto(`/products/e2e-${run}-r250`))?.status()).toBe(404);

  // category with products can't be deleted (modal -> error toast)
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: `Delete E2E ${run} Servers` }).click();
  await confirm(page);
  await expect(toast(page, "still used by products")).toBeVisible();

  // delete product from the table, then the category
  await page.goto("/admin/products?q=" + run);
  await page.getByRole("button", { name: `Delete E2E ${run} PowerEdge R250 v2` }).click();
  await confirm(page);
  await expect(toast(page, "Product deleted.")).toBeVisible();
  await expect(page.getByText("No products match.")).toBeVisible();
  await page.goto("/admin/categories");
  await page.getByRole("button", { name: `Delete E2E ${run} Servers` }).click();
  await confirm(page);
  await expect(toast(page, "Category deleted.")).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(`E2E ${run} Servers`) })).toHaveCount(0);
});

test("brand logo: upload, white logo refused, shows on home page and table, remove", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  const name = `E2E ${run} Logo Co`;
  const svg = (ink: string) => ({ name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect x="100" y="175" width="200" height="50" fill="${ink}"/></svg>`) });

  await page.goto("/admin/brands");
  await page.getByRole("button", { name: "New brand" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Name", { exact: true }).fill(name);
  await dlg.getByLabel("URL slug").fill(`e2e-${run}-logo`);
  await dlg.getByLabel("Upload logo").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
  await expect(dlg.getByText("Use SVG, PNG, JPG, WebP or AVIF.")).toBeVisible();
  await dlg.getByLabel("Upload logo").setInputFiles(svg("#fff"));
  await expect(dlg.getByText("This logo is white")).toBeVisible();
  await dlg.getByLabel("Upload logo").setInputFiles(svg("#c00"));
  const preview = dlg.getByRole("img", { name: "Logo preview" });
  await expect(preview).toHaveAttribute("src", /\/product-images\/brands\/[\w-]+-800x200\.png$/); // margins trimmed: 200x50 -> 4:1
  const src = (await preview.getAttribute("src"))!;
  uploaded.push(src);
  await dlg.getByRole("button", { name: "Create brand" }).click();
  await expect(toast(page, "Brand created.")).toBeVisible();
  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row.locator("img")).toHaveAttribute("src", src);

  await page.goto("/");
  const logo = page.getByRole("region", { name: "Our trusted brands" }).getByRole("img", { name });
  await logo.scrollIntoViewIfNeeded();
  await expect(logo).toHaveAttribute("src", src);
  await expect.poll(() => logo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(800);

  // remove -> back to the name
  await page.goto("/admin/brands");
  await row.getByRole("button", { name: `Edit ${name}` }).click();
  await dlg.getByRole("button", { name: "Remove logo" }).click();
  await dlg.getByRole("button", { name: "Save brand" }).click();
  await expect(toast(page, "Brand updated.")).toBeVisible();
  await expect(row.getByText("None", { exact: true })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Our trusted brands" }).getByRole("link", { name })).toHaveText(name);
});

test("lead: status persists, notes shown, delete returns to the table, CSV export", async ({ page }) => {
  await page.route("https://wa.me/**", (r) => r.fulfill({ body: "stub" }));
  await page.goto("/products/dell-latitude-5440-i5-1345u-16gb-512gb-ssd");
  await page.getByRole("button", { name: "Get Latest Price & Discount" }).click();
  // the form always opens empty
  await expect(page.getByLabel("Your name")).toHaveValue("");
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
  await pick(page, /Status for/, "Contacted", row);
  await expect(toast(page, "Marked as contacted.")).toBeVisible();
  // survives reload and switching modules (bug #10)
  await page.reload();
  await expect(row.getByRole("combobox", { name: /Status for/ })).toHaveText(/Contacted/);
  await page.goto("/admin/products");
  await page.goto(`/admin/leads?q=${run}`);
  await expect(row.getByRole("combobox", { name: /Status for/ })).toHaveText(/Contacted/);

  // detail: update status + notes -> back to table, notes visible there
  await row.getByRole("link", { name: `Open lead E2E ${run} Buyer` }).click();
  await expect(page.getByRole("heading", { level: 1, name: `E2E ${run} Buyer` })).toBeVisible();
  await pick(page, "Status", "Quoted", page.getByRole("main"));
  await page.getByRole("textbox", { name: "Internal notes" }).fill("Quoted 7 units, follow up Friday");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(toast(page, "Lead updated.")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/leads$/);
  await page.goto(`/admin/leads?q=${run}`);
  await expect(row).toContainText("Quoted 7 units, follow up Friday");
  await row.getByRole("link", { name: `Open lead E2E ${run} Buyer` }).click();
  await expect(page.getByRole("region", { name: "Internal notes" })).toContainText("Quoted 7 units, follow up Friday");
  await expect(page.getByRole("link", { name: "Reply on WhatsApp" })).toHaveAttribute("href", /wa\.me\/923001234567\?text=/);

  const res = await page.request.get(`/admin/leads/export?q=${run}`);
  expect(res.headers()["content-type"]).toContain("text/csv");
  const csv = await res.text();
  expect(csv).toContain(`E2E ${run} Buyer`);
  expect(csv).toContain("Quoted 7 units");

  // delete from the detail page -> lands on the leads table (not a 404)
  await page.getByRole("button", { name: "Delete lead" }).click();
  await confirm(page);
  await expect(page).toHaveURL(/\/admin\/leads$/);
  await expect(page.getByRole("heading", { name: "Leads" })).toBeVisible();
  await expect(page.getByText("Not found")).toHaveCount(0);

  // export requires auth
  const anon = await page.context().browser()!.newContext();
  const r2 = await anon.request.get(`${new URL(page.url()).origin}/admin/leads/export`, { maxRedirects: 0 });
  expect([302, 303, 307]).toContain(r2.status());
  await anon.close();
});

test("team: add admin via modal, they log in, change password, removal via modal", async ({ page }) => {
  await login(page);
  await page.goto("/admin/team");
  const second = { email: `e2e-second-${run}@example.test`, password: `Sec0nd-${run}` };
  await page.getByRole("button", { name: "Add admin" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Email").fill(second.email);
  await dlg.getByLabel("Temporary password").fill(second.password);
  await dlg.getByLabel("Confirm password").fill(second.password);
  await dlg.getByRole("button", { name: "Add admin" }).click();
  await expect(toast(page, "created")).toBeVisible();
  await expect(page.getByRole("button", { name: `Remove ${ADMIN.email}` })).toHaveCount(0); // can't remove yourself

  // new admin signs in and changes password
  await signOut(page);
  await login(page, second);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.goto("/admin/account");
  await page.getByLabel("New password", { exact: true }).fill(`${second.password}-new`);
  await page.getByLabel("Confirm new password").fill(`${second.password}-new`);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(toast(page, "Password updated.")).toBeVisible();
  await signOut(page);
  await login(page, { email: second.email, password: `${second.password}-new` });
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  // first admin removes the second
  await signOut(page);
  await login(page);
  await page.goto("/admin/team");
  await page.getByRole("button", { name: `Remove ${second.email}` }).click();
  await confirm(page, "Remove");
  await expect(toast(page, "Admin access removed.")).toBeVisible();
  await signOut(page);
  await login(page, { email: second.email, password: `${second.password}-new` });
  await expect(alert(page).first()).toContainText("does not have admin access");
});

test("forgot password page gives the same answer for any email", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/admin\/forgot-password$/);
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Login to your account" })).toHaveCount(0);
  // Next 16 keeps the previous (login) page mounted but hidden for instant back-navigation
  await page.getByLabel("Email address").filter({ visible: true }).fill(`nobody-${run}@example.test`);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(toast(page, "If that email has an account")).toBeVisible();
});
