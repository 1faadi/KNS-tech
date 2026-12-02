"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { site } from "@/config/site";
import { buildWhatsAppUrl, parseLead, type LeadErrors, type LeadInput } from "@/lib/lead";
import { adminDb } from "@/lib/supabase";

export type LeadState = {
  ok: boolean;
  waUrl?: string;
  error?: string;
  errors?: LeadErrors;
  values?: Record<string, string>;
};

const RATE_LIMIT = Number(process.env.LEAD_RATE_LIMIT) || 5; // leads per IP per 10 minutes

export async function submitLead(_prev: LeadState, fd: FormData): Promise<LeadState> {
  // Honeypot: real users never see this field. Pretend success, store nothing.
  if (fd.get("website")) return { ok: true, waUrl: `https://wa.me/${site.whatsapp}` };

  const { data, errors } = parseLead(fd);
  if (!data) {
    const values: Record<string, string> = {};
    for (const k of ["name", "phone", "quantity", "message"]) values[k] = String(fd.get(k) ?? "");
    return { ok: false, errors, values };
  }
  // Only ever link back to our own site.
  data.sourceUrl = data.sourceUrl.startsWith("/") ? site.url + data.sourceUrl : "";

  let ref: string | undefined;
  if (adminDb) {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
    const ipHash = createHash("sha256")
      .update(ip + (process.env.LEAD_IP_SALT ?? ""))
      .digest("hex")
      .slice(0, 32);

    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { count } = await adminDb
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", since);
    if ((count ?? 0) >= RATE_LIMIT) {
      return {
        ok: false,
        error: "Too many requests from your network. Please message us on WhatsApp directly.",
        waUrl: buildWhatsAppUrl(site.whatsapp, data),
      };
    }

    const { data: row, error } = await adminDb
      .from("leads")
      .insert({
        name: data.name,
        phone: data.phone,
        quantity: data.quantity,
        message: data.message || null,
        product_id: data.productId,
        product_name: data.productName || null,
        source_url: data.sourceUrl || null,
        ip_hash: ipHash,
      })
      .select("id")
      .single();
    // Never block the customer: on DB failure they still reach WhatsApp with full details.
    if (error) console.error("[lead] insert failed", error.message);
    else ref = String(row.id).slice(0, 8).toUpperCase();
  } else {
    console.warn("[lead] Supabase not configured; lead not stored", data);
  }

  after(() => notifyByEmail(data, ref));
  return { ok: true, waUrl: buildWhatsAppUrl(site.whatsapp, data, ref) };
}

/** Optional email alert via Resend (set RESEND_API_KEY + LEAD_NOTIFY_EMAIL). */
async function notifyByEmail(lead: LeadInput, ref?: string) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFY_EMAIL;
  if (!key || !to) return;
  const text = [
    `Product: ${lead.productName || "(general enquiry)"}`,
    `Quantity: ${lead.quantity}`,
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `WhatsApp: https://wa.me/${lead.phone.replace(/\D/g, "").replace(/^0/, "92")}`,
    lead.message && `Message: ${lead.message}`,
    lead.sourceUrl && `Page: ${lead.sourceUrl}`,
    ref && `Ref: ${ref}`,
  ]
    .filter(Boolean)
    .join("\n");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.LEAD_FROM_EMAIL ?? `${site.name} <onboarding@resend.dev>`,
      to: to.split(","),
      subject: `New price request: ${lead.productName || "General enquiry"} (x${lead.quantity})`,
      text,
    }),
  }).catch((e: Error) => ({ ok: false, statusText: e.message }) as const);
  if (!res.ok) console.error("[lead] email notify failed", res.statusText);
}
