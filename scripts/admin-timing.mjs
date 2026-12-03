// Times admin pages (signed in) against a running server. Usage: node _timing.mjs http://localhost:3100
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const base = process.argv[2] ?? "http://localhost:3100";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const who = { email: `timing-${Date.now()}@example.test`, password: "Timing-pass-123" };
const u = await db.auth.admin.createUser({ ...who, email_confirm: true, app_metadata: { is_admin: true } });
await db.from("admins").upsert({ user_id: u.data.user.id, email: who.email });
const b = await chromium.launch();
const p = await b.newPage();
try {
  await p.goto(`${base}/admin/login`);
  await p.getByLabel("Email address").fill(who.email);
  await p.getByLabel("Password", { exact: true }).fill(who.password);
  let t = Date.now();
  await p.getByRole("button", { name: "Login", exact: true }).click();
  await p.getByRole("heading", { name: "Dashboard" }).waitFor({ timeout: 30000 });
  console.log(`login -> dashboard: ${Date.now() - t}ms`);
  for (const path of ["/admin", "/admin/leads", "/admin/products", "/admin/categories", "/admin/brands", "/admin/team"]) {
    for (const round of [1, 2]) {
      t = Date.now();
      await p.goto(base + path);
      await p.locator('[aria-busy="true"]').first().waitFor({ state: "detached", timeout: 30000 }).catch(() => {});
      await p.locator("main h1").first().waitFor({ timeout: 30000 });
      console.log(`${path.padEnd(18)} round ${round}: ${Date.now() - t}ms`);
    }
  }
} finally {
  await b.close();
  await db.auth.admin.deleteUser(u.data.user.id);
}
