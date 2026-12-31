// Open a one-time "set your password" page for an admin, creating the admin if needed. No email is sent.
//   npm run admin:link -- owner@example.pk
// The link signs in as that admin (single use, expires in about an hour), so it is opened, never printed.
import { createClient } from "@supabase/supabase-js";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

// .env.local points at localhost; admins sign in on the live site. ADMIN_SITE overrides it (e.g. a Netlify deploy URL while DNS spreads).
const SITE = process.env.ADMIN_SITE ?? "https://kethwaaltech.com";
const email = process.argv[2]?.trim().toLowerCase();
if (!/^\S+@\S+\.\S+$/.test(email ?? "")) {
  console.error("Usage: npm run admin:link -- <email>");
  process.exit(1);
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const app_metadata = { is_admin: true };
const created = await sb.auth.admin.createUser({ email, email_confirm: true, app_metadata });
if (created.error && created.error.code !== "email_exists") throw created.error;

const { data, error } = await sb.auth.admin.generateLink({ type: "recovery", email });
if (error) throw error;
if (!created.data.user) {
  const r = await sb.auth.admin.updateUserById(data.user.id, { app_metadata });
  if (r.error) throw r.error;
}
const up = await sb.from("admins").upsert({ user_id: data.user.id, email });
if (up.error) throw up.error;

const url = `${SITE}/auth/confirm?token_hash=${data.properties.hashed_token}&type=recovery&next=/admin/account`;
const [cmd, args] =
  process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
if (process.env.ADMIN_LINK_STDOUT) console.log(url); // for tests
else spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
console.log(`Admin ready: ${email}. Set the password on the page that opens.`);
