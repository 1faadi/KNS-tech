import { requireAdmin } from "@/lib/admin";
import { LEAD_STATUSES, safeFilterTerm, toCsv } from "@/lib/admin-forms";

const COLS = ["created_at", "status", "name", "phone", "product_name", "quantity", "message", "notes", "source_url", "id"];

export async function GET(req: Request) {
  const { sb } = await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const status = LEAD_STATUSES.find((s) => s === sp.get("status"));
  const q = safeFilterTerm(sp.get("q") ?? undefined);

  // ponytail: caps at 10k rows per export; page it if lead volume ever exceeds that
  let query = sb.from("leads").select(COLS.join(",")).order("created_at", { ascending: false }).limit(10000);
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,product_name.ilike.%${q}%`);
  const { data, error } = await query;
  if (error) return new Response(error.message, { status: 500 });

  const date = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + toCsv(data as unknown as Record<string, unknown>[], COLS), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${status ?? "all"}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
