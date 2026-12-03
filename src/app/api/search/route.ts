import { getProducts } from "@/lib/catalog";

/** Live search suggestions for the header search box: GET /api/search?q=hp+laptop */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (q.length < 2) return Response.json({ items: [], total: 0 });
  const { items, total } = await getProducts({ q }); // cached per query (catalog tag)
  return Response.json(
    {
      total,
      items: items.slice(0, 6).map((p) => ({
        slug: p.slug,
        name: p.name,
        image: p.images[0] ?? null,
        category: p.category.name,
        brand: p.brand?.name ?? null,
      })),
    },
    // Netlify's CDN ignores the query string in its cache key unless told to vary on it.
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300", "Netlify-Vary": "query=q" } },
  );
}
