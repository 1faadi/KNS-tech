import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { supabaseConfigured, supabaseServer } from "./supabase-server";

/**
 * Data Access Layer guard. Every admin page AND server action calls this.
 * RLS (is_admin()) enforces the same rule again in the database.
 */
export const requireAdmin = cache(async () => {
  await connection(); // admin is always per-request; never try to prerender it
  if (!supabaseConfigured) redirect("/admin/login?e=config");
  const sb = await supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: row } = await sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!row) redirect("/admin/login?e=forbidden");
  return { sb, user };
});

export const ADMIN_PAGE_SIZE = 50;
