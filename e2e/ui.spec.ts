// Responsive + accessibility gate: every page at phone/tablet/desktop width must have
// no horizontal overflow and no serious/critical axe violations (incl. WCAG AA colour contrast).
import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [375, 768, 1280];
const PUBLIC = ["/", "/products", "/category/laptops", "/products/dell-latitude-5440-i5-1345u-16gb-512gb-ssd", "/contact", "/admin/login", "/does-not-exist"];
const ADMIN = ["/admin", "/admin/leads", "/admin/products", "/admin/products/new", "/admin/categories", "/admin/brands", "/admin/team", "/admin/account"];

async function audit(page: Page, path: string) {
  // wait for streamed content (admin skeletons) to finish before auditing
  await page.locator('[aria-busy="true"]').first().waitFor({ state: "detached", timeout: 15_000 }).catch(() => {});
  const { overflow, culprits } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    culprits: [...document.querySelectorAll("body *")]
      .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && (!e.closest(".overflow-x-auto") || ["absolute", "fixed"].includes(getComputedStyle(e).position)))
      .slice(0, 4)
      .map((e) => `${e.tagName}.${String(e.getAttribute("class")).slice(0, 50)}`),
  }));
  expect(overflow, `${path} scrolls sideways by ${overflow}px: ${culprits.join(" | ")}`).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .disableRules(["region"]) // landmark nit, not a real barrier
    .analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(
    serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`),
    `${path} a11y`,
  ).toEqual([]);
}

test.describe("public pages", () => {
  for (const w of WIDTHS) {
    test(`responsive + a11y @${w}px`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: w, height: 900 });
      for (const path of PUBLIC) {
        await page.goto(path);
        await page.waitForLoadState("load");
        await audit(page, `${path} @${w}`);
      }
    });
  }
});

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

test.describe("admin pages", () => {
  test.skip(!url || !service, "needs Supabase env");
  const run = crypto.randomUUID().slice(0, 8);
  const who = { email: `e2e-ui-${run}@example.test`, password: `Ui-${run}-pass` };

  test.beforeAll(async () => {
    const db = createClient(url!, service!, { auth: { persistSession: false } });
    const { data } = await db.auth.admin.createUser({ ...who, email_confirm: true });
    await db.from("admins").upsert({ user_id: data.user!.id, email: who.email });
  });
  test.afterAll(async () => {
    const db = createClient(url!, service!, { auth: { persistSession: false } });
    const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
    for (const u of data?.users ?? []) if (u.email === who.email) await db.auth.admin.deleteUser(u.id);
  });

  for (const w of WIDTHS) {
    test(`responsive + a11y @${w}px`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto("/admin/login");
      await page.getByLabel("Email address").fill(who.email);
      await page.getByLabel("Password", { exact: true }).fill(who.password);
      await page.getByRole("button", { name: "Login", exact: true }).click();
      await page.waitForURL(/\/admin$/);
      for (const path of ADMIN) {
        await page.goto(path);
        await page.waitForLoadState("load");
        await audit(page, `${path} @${w}`);
      }
    });
  }
});
