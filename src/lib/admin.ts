import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { supabaseConfigured, supabaseServer } from "./supabase-server";

/**
 * Data Access Layer guard. Every admin page AND server action calls this.
 *
 * Fast path: the session JWT is verified locally (ES256 signing keys, no network) and carries
 * `app_metadata.is_admin`, so most requests make zero extra round trips to Supabase
 * (Supabase is in Sydney, Netlify functions in Ohio: each round trip costs ~200ms).
 * Slow path (token issued before the flag existed): one lookup in `admins`.
 * Either way RLS (`is_admin()`, backed by the admins table) enforces access on every query,
 * so a revoked admin with a not-yet-expired token still can't read or change data.
 */
export const requireAdmin = cache(async () => {
  await connection(); // admin is always per-request; never prerender it
  if (!supabaseConfigured) redirect("/admin/login?e=config");
  const sb = await supabaseServer();
  const { data } = await sb.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/admin/login");

  let isAdmin = (claims.app_metadata as { is_admin?: boolean } | undefined)?.is_admin === true;
  if (!isAdmin) {
    const { data: row } = await sb.from("admins").select("user_id").eq("user_id", claims.sub).maybeSingle();
    isAdmin = !!row;
  }
  if (!isAdmin) redirect("/admin/login?e=forbidden");
  return { sb, user: { id: claims.sub, email: (claims.email as string | undefined) ?? "" } };
});

export const ADMIN_PAGE_SIZE = 50;
