"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  parseBrand,
  parseCategory,
  parseLeadUpdate,
  parsePassword,
  parseProduct,
  safeNext,
  type FieldErrors,
} from "@/lib/admin-forms";
import { requireAdmin } from "@/lib/admin";
import { adminDb } from "@/lib/supabase";
import { supabaseConfigured, supabaseServer } from "@/lib/supabase-server";

export type FormState = { ok?: boolean; message?: string; errors?: FieldErrors };

type PgError = { code?: string; message: string } | null;

/** Turn DB constraint errors into field messages admins understand. */
function dbError(e: PgError): FormState {
  if (e?.code === "23505") return { errors: { slug: "This slug is already used. Pick another." } };
  if (e?.code === "23503") return { message: "It is still used by products. Move or delete those first." };
  if (e?.code === "23514") return { message: "A value is out of the allowed range." };
  console.error("[admin] db error", e);
  return { message: "Could not save. Please try again." };
}

const idFrom = (fd: FormData) => {
  const n = Number(fd.get("id"));
  return Number.isInteger(n) && n > 0 ? n : null;
};

// ---------------------------------------------------------------- auth

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { message: "Supabase is not configured." };
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { message: "Enter email and password." };

  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { message: "Wrong email or password." };

  const { data: row } = await sb.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!row) {
    await sb.auth.signOut();
    return { message: "This account does not have admin access." };
  }
  redirect(safeNext(String(fd.get("next") ?? "")));
}

export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { message: "Supabase is not configured." };
  const email = String(fd.get("email") ?? "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { errors: { email: "Enter a valid email." } };
  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const sb = await supabaseServer();
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/admin/account`,
  });
  if (error) console.error("[admin] reset email", error.message);
  // Same answer either way: don't reveal which emails exist.
  return { ok: true, message: "If that email has an account, a reset link is on its way." };
}

export async function signOut() {
  const sb = await supabaseServer();
  await sb.auth.signOut();
  redirect("/admin/login");
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const p = parsePassword(fd);
  if (p.errors) return { errors: p.errors };
  const { error } = await sb.auth.updateUser({ password: p.data });
  if (error) return { message: error.message };
  return { ok: true, message: "Password updated." };
}

// ---------------------------------------------------------------- products

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = idFrom(fd);
  const p = parseProduct(fd);
  if (p.errors) return { errors: p.errors, message: "Please fix the highlighted fields." };

  const q = id
    ? sb.from("products").update(p.data).eq("id", id).select("id").single()
    : sb.from("products").insert(p.data).select("id").single();
  const { data, error } = await q;
  if (error) return dbError(error);
  updateTag("catalog");
  redirect(`/admin/products/${data.id}?saved=1`);
}

export async function deleteProduct(fd: FormData) {
  const { sb } = await requireAdmin();
  const id = idFrom(fd);
  if (!id) return;
  const { data } = await sb.from("products").delete().eq("id", id).select("images").maybeSingle();
  // Best-effort cleanup of images we host in Supabase Storage.
  const marker = "/storage/v1/object/public/product-images/";
  const paths = (data?.images ?? [])
    .filter((u: string) => u.includes(marker))
    .map((u: string) => decodeURIComponent(u.split(marker)[1]));
  if (paths.length) await sb.storage.from("product-images").remove(paths);
  updateTag("catalog");
  redirect("/admin/products?deleted=1");
}

export async function toggleProduct(fd: FormData) {
  const { sb } = await requireAdmin();
  const id = idFrom(fd);
  const field = String(fd.get("field"));
  if (!id || !["is_active", "featured", "in_stock"].includes(field)) return;
  await sb.from("products").update({ [field]: fd.get("value") === "true" }).eq("id", id);
  updateTag("catalog");
  refresh();
}

// ---------------------------------------------------------------- categories & brands

export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = idFrom(fd);
  const p = parseCategory(fd);
  if (p.errors) return { errors: p.errors };
  const { error } = id
    ? await sb.from("categories").update(p.data).eq("id", id)
    : await sb.from("categories").insert(p.data);
  if (error) return dbError(error);
  updateTag("catalog");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategory(fd: FormData) {
  const { sb } = await requireAdmin();
  const { error } = await sb.from("categories").delete().eq("id", idFrom(fd) ?? 0);
  if (error) redirect(`/admin/categories?error=${encodeURIComponent(dbError(error).message ?? "Delete failed")}`);
  updateTag("catalog");
  redirect("/admin/categories?deleted=1");
}

export async function saveBrand(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = idFrom(fd);
  const p = parseBrand(fd);
  if (p.errors) return { errors: p.errors };
  const { error } = id ? await sb.from("brands").update(p.data).eq("id", id) : await sb.from("brands").insert(p.data);
  if (error) return dbError(error);
  updateTag("catalog");
  redirect("/admin/brands?saved=1");
}

export async function deleteBrand(fd: FormData) {
  const { sb } = await requireAdmin();
  // products.brand_id is ON DELETE SET NULL, so this never blocks
  await sb.from("brands").delete().eq("id", idFrom(fd) ?? 0);
  updateTag("catalog");
  redirect("/admin/brands?deleted=1");
}

// ---------------------------------------------------------------- leads

export async function updateLead(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const p = parseLeadUpdate(fd);
  if (p.errors) return { errors: p.errors };
  const { error } = await sb
    .from("leads")
    .update({ ...p.data, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return dbError(error);
  return { ok: true, message: "Saved." };
}

/** Quick status change from the leads table (no notes). */
export async function setLeadStatus(fd: FormData) {
  const { sb } = await requireAdmin();
  const p = parseLeadUpdate(fd);
  if (p.errors) return;
  await sb
    .from("leads")
    .update({ status: p.data.status, updated_at: new Date().toISOString() })
    .eq("id", String(fd.get("id")));
  refresh();
}

export async function deleteLead(fd: FormData) {
  const { sb } = await requireAdmin();
  await sb.from("leads").delete().eq("id", String(fd.get("id")));
  redirect("/admin/leads?deleted=1");
}

// ---------------------------------------------------------------- team

export async function addAdmin(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  if (!adminDb) return { message: "SUPABASE_SERVICE_ROLE_KEY is not set on the server." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { errors: { email: "Enter a valid email." } };
  const pw = parsePassword(fd);
  if (pw.errors) return { errors: pw.errors };

  let userId: string | undefined;
  const created = await adminDb.auth.admin.createUser({ email, password: pw.data, email_confirm: true });
  if (created.data.user) userId = created.data.user.id;
  else {
    // Existing auth user: find it and grant access (password unchanged).
    // ponytail: scans first 1000 users; fine for a small team
    const { data } = await adminDb.auth.admin.listUsers({ perPage: 1000 });
    userId = data?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!userId) return { message: created.error?.message ?? "Could not create user." };
  }
  const { error } = await adminDb.from("admins").upsert({ user_id: userId, email });
  if (error) return dbError(error);
  return { ok: true, message: created.data.user ? `Admin ${email} created. Share the password with them.` : `${email} already had an account and now has admin access (their password is unchanged).` };
}

export async function removeAdmin(fd: FormData) {
  const { user } = await requireAdmin();
  if (!adminDb) redirect("/admin/team?error=" + encodeURIComponent("Service role key not set."));
  const target = String(fd.get("user_id"));
  if (target === user.id) redirect("/admin/team?error=" + encodeURIComponent("You can't remove yourself."));
  const { count } = await adminDb.from("admins").select("user_id", { count: "exact", head: true });
  if ((count ?? 0) <= 1) redirect("/admin/team?error=" + encodeURIComponent("Keep at least one admin."));
  await adminDb.from("admins").delete().eq("user_id", target);
  redirect("/admin/team?deleted=1");
}
