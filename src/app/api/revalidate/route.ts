import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

/**
 * POST /api/revalidate  with header  Authorization: Bearer <REVALIDATE_SECRET>
 * Point a Supabase Database Webhook (products/categories/brands, all events) here.
 */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag("catalog", "max");
  return Response.json({ ok: true });
}
