"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  isHttpUrl,
  LEAD_STATUSES,
  parseBrand,
  parseCategory,
  parseLeadUpdate,
  parsePassword,
  parseProduct,
  safeNext,
  type FieldErrors,
  type LeadStatus,
} from "@/lib/admin-forms";
import { requireAdmin } from "@/lib/admin";
import { uploadRemoteImage } from "@/lib/cloudinary";
import { adminDb } from "@/lib/supabase";
import { supabaseConfigured, supabaseServer } from "@/lib/supabase-server";

/** One result shape for every admin mutation. The client shows `message` as a toast and follows `redirectTo`. */
export type FormState = { ok?: boolean; message?: string; errors?: FieldErrors; redirectTo?: string };
export type ActionResult = FormState;

type PgError = { code?: string; message: string } | null;

/** Turn DB constraint errors into messages admins understand. */
function dbError(e: PgError): FormState {
  if (e?.code === "23505") return { ok: false, errors: { slug: "This slug is already used. Pick another." }, message: "This slug is already used." };
  if (e?.code === "23503") return { ok: false, message: "It is still used by products. Move or delete those products first." };
  if (e?.code === "23514") return { ok: false, message: "A value is out of the allowed range." };
  console.error("[admin] db error", e);
  return { ok: false, message: "Could not save. Please try again." };
}

/** Clear the browser's cached admin pages so lists never show stale rows after a change. */
function changed(catalog = false) {
  if (catalog) updateTag("catalog");
  revalidatePath("/admin", "layout");
}

/** Redirect after a successful save and show `message` as a toast on the next page (flash cookie). */
async function doneRedirect(message: string, to: string): Promise<never> {
  (await cookies()).set("kns_flash", message, { path: "/admin", maxAge: 60, sameSite: "lax" });
  redirect(to);
}

const toId = (v: FormDataEntryValue | number | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// ---------------------------------------------------------------- auth

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { message: "Supabase is not configured." };
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const errors: FieldErrors = {};
  if (!email) errors.email = "Enter your email.";
  if (!password) errors.password = "Enter your password.";
  if (Object.keys(errors).length) return { errors };

  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { message: "Wrong email or password." };

  const { data: row } = await sb.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!row) {
    await sb.auth.signOut();
    return { message: "This account does not have admin access." };
  }
  // Put the admin flag into the session token so later page loads skip the admins lookup.
  if (data.user.app_metadata?.is_admin !== true && adminDb) {
    await adminDb.auth.admin.updateUserById(data.user.id, { app_metadata: { is_admin: true } });
    await sb.auth.refreshSession();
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
  const id = toId(fd.get("id"));
  const p = parseProduct(fd);
  if (p.errors) return { errors: p.errors };

  const { error } = id
    ? await sb.from("products").update(p.data).eq("id", id)
    : await sb.from("products").insert(p.data);
  if (error) return dbError(error);
  changed(true);
  return doneRedirect(id ? "Product updated." : "Product created.", "/admin/products");
}

export async function deleteProduct(id: number): Promise<ActionResult> {
  const { sb } = await requireAdmin();
  if (!toId(id)) return { ok: false, message: "Unknown product." };
  const { data, error } = await sb.from("products").delete().eq("id", id).select("images").maybeSingle();
  if (error) return dbError(error);
  // Best-effort cleanup of images we host in Supabase Storage.
  const marker = "/storage/v1/object/public/product-images/";
  const paths = (data?.images ?? [])
    .filter((u: string) => u.includes(marker))
    .map((u: string) => decodeURIComponent(u.split(marker)[1]));
  if (paths.length) await sb.storage.from("product-images").remove(paths);
  changed(true);
  // No redirectTo: from the table we stay put (filters kept); on the edit page the re-render
  // finds the product gone and redirects to the table itself.
  return { ok: true, message: "Product deleted." };
}

export async function toggleProduct(id: number, field: "is_active" | "featured" | "in_stock", value: boolean): Promise<ActionResult> {
  const { sb } = await requireAdmin();
  if (!toId(id) || !["is_active", "featured", "in_stock"].includes(field)) return { ok: false, message: "Invalid change." };
  const { error } = await sb.from("products").update({ [field]: value }).eq("id", id);
  if (error) return dbError(error);
  changed(true);
  return { ok: true, message: "Updated." };
}

/** Pasted image link → re-hosted on Cloudinary (validates it is a real image; next/image can always load it). */
export async function importImageUrl(url: string): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const u = url.trim();
  if (!isHttpUrl(u)) return { error: "Enter a valid http(s) image link." };
  if (/res\.cloudinary\.com\/ddqoczyyf\//.test(u)) return { url: u }; // already ours
  return uploadRemoteImage(u);
}

// ---------------------------------------------------------------- categories & brands

export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = toId(fd.get("id"));
  const p = parseCategory(fd);
  if (p.errors) return { errors: p.errors };
  const { error } = id ? await sb.from("categories").update(p.data).eq("id", id) : await sb.from("categories").insert(p.data);
  if (error) return dbError(error);
  changed(true);
  return { ok: true, message: id ? "Category updated." : "Category created." };
}

export async function deleteCategory(id: number): Promise<ActionResult> {
  const { sb } = await requireAdmin();
  const { error } = await sb.from("categories").delete().eq("id", toId(id) ?? 0);
  if (error) return dbError(error);
  changed(true);
  return { ok: true, message: "Category deleted." };
}

export async function saveBrand(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = toId(fd.get("id"));
  const p = parseBrand(fd);
  if (p.errors) return { errors: p.errors };
  const { error } = id ? await sb.from("brands").update(p.data).eq("id", id) : await sb.from("brands").insert(p.data);
  if (error) return dbError(error);
  changed(true);
  return { ok: true, message: id ? "Brand updated." : "Brand created." };
}

export async function deleteBrand(id: number): Promise<ActionResult> {
  const { sb } = await requireAdmin();
  // products.brand_id is ON DELETE SET NULL, so this never blocks
  const { error } = await sb.from("brands").delete().eq("id", toId(id) ?? 0);
  if (error) return dbError(error);
  changed(true);
  return { ok: true, message: "Brand deleted." };
}

// ---------------------------------------------------------------- leads

export async function updateLead(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const p = parseLeadUpdate(fd);
  if (p.errors) return { errors: p.errors };
  const { data, error } = await sb
    .from("leads")
    .update({ ...p.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id");
  if (error) return dbError(error);
  if (!data?.length) return { ok: false, message: "Lead not found (it may have been deleted)." };
  changed();
  return doneRedirect("Lead updated.", "/admin/leads");
}

/** Quick status change from the leads table. Returns the saved row so the UI can confirm it. */
export async function setLeadStatus(id: string, status: LeadStatus): Promise<ActionResult> {
  const { sb } = await requireAdmin();
  if (!LEAD_STATUSES.includes(status)) return { ok: false, message: "Invalid status." };
  const { data, error } = await sb
    .from("leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("status");
  if (error) return dbError(error);
  if (!data?.length) return { ok: false, message: "Lead not found." };
  changed();
  return { ok: true, message: `Marked as ${status}.` };
}

export async function deleteLead(id: string): Promise<ActionResult> {
  const { sb } = await requireAdmin();
  const { error } = await sb.from("leads").delete().eq("id", id);
  if (error) return dbError(error);
  changed();
  return { ok: true, message: "Lead deleted." }; // detail page redirects itself once the lead is gone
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
  const created = await adminDb.auth.admin.createUser({
    email,
    password: pw.data,
    email_confirm: true,
    app_metadata: { is_admin: true },
  });
  if (created.data.user) userId = created.data.user.id;
  else {
    // Existing auth user: find it and grant access (password unchanged).
    // ponytail: scans first 1000 users; fine for a small team
    const { data } = await adminDb.auth.admin.listUsers({ perPage: 1000 });
    userId = data?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!userId) return { message: created.error?.message ?? "Could not create user." };
    await adminDb.auth.admin.updateUserById(userId, { app_metadata: { is_admin: true } });
  }
  const { error } = await adminDb.from("admins").upsert({ user_id: userId, email });
  if (error) return dbError(error);
  changed();
  return {
    ok: true,
    message: created.data.user
      ? `Admin ${email} created. Share the password with them privately.`
      : `${email} already had an account and now has admin access (password unchanged).`,
  };
}

export async function removeAdmin(userId: string): Promise<ActionResult> {
  const { user } = await requireAdmin();
  if (!adminDb) return { ok: false, message: "Service role key not set." };
  if (userId === user.id) return { ok: false, message: "You can't remove yourself." };
  const { count } = await adminDb.from("admins").select("user_id", { count: "exact", head: true });
  if ((count ?? 0) <= 1) return { ok: false, message: "Keep at least one admin." };
  await adminDb.from("admins").delete().eq("user_id", userId);
  await adminDb.auth.admin.updateUserById(userId, { app_metadata: { is_admin: false } });
  changed();
  return { ok: true, message: "Admin access removed." };
}
