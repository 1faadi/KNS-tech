// Create (or promote) an admin login.
//   npm run admin:create -- owner@example.pk 'a-strong-password'
// Reads NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from .env.local / env.
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error("Usage: npm run admin:create -- <email> <password (min 8 chars)>");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });
let id;
const created = await sb.auth.admin.createUser({ email, password, email_confirm: true });
if (created.data.user) id = created.data.user.id;
else {
  const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
  const u = data?.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
  if (!u) throw created.error;
  id = u.id;
  const { error } = await sb.auth.admin.updateUserById(id, { password });
  if (error) throw error;
}
const { error } = await sb.from("admins").upsert({ user_id: id, email: email.toLowerCase() });
if (error) throw error;
console.log(`Admin ready: ${email}`);
