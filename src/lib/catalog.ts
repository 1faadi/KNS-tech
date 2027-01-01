// Every read is cached (tag "catalog"). Edit data in Supabase, then hit POST /api/revalidate
// (or wire a Supabase Database Webhook to it) to refresh the site within seconds.
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { site } from "@/config/site";
import { searchTerms, wordRe } from "./lead";
import { sampleBrands, sampleCategories, sampleProducts } from "./sample-data";
import { db } from "./supabase";
import type { Brand, Category, Product, ProductFilters, ProductPage } from "./types";

const COLS =
  "id,slug,name,sku,short_description,description,specs,images,in_stock,featured,updated_at";

function fail(what: string, error: { message: string }): never {
  throw new Error(`Supabase ${what} failed: ${error.message}`);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!db) return sampleCategories;
  const { data, error } = await db
    .from("categories")
    .select("slug,name,description,intro,image_url")
    .order("sort_order")
    .order("name");
  if (error) fail("categories", error);
  return data;
}

export async function getCategory(slug: string): Promise<Category | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

export async function getBrands(): Promise<Brand[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!db) return sampleBrands;
  const { data, error } = await db.from("brands").select("slug,name,logo_url").order("name");
  if (error) fail("brands", error);
  return data;
}

export async function getProducts(f: ProductFilters): Promise<ProductPage> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const page = f.page ?? 1;
  const size = site.pageSize;
  const terms = searchTerms(f.q);

  if (!db) {
    const all = sampleProducts.filter((p) => {
      const hay = `${p.name} ${p.sku ?? ""} ${p.short_description ?? ""} ${p.brand?.name ?? ""} ${p.category.name}`.toLowerCase();
      return (
        (!f.category || p.category.slug === f.category) &&
        (!f.brand || p.brand?.slug === f.brand) &&
        terms.every((t) => hay.includes(t))
      );
    });
    const sorted = all.sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
    return paged(sorted.slice((page - 1) * size, page * size), all.length, page);
  }

  let q = db
    .from("products")
    .select(
      `${COLS},category:categories!inner(slug,name),brand:brands${f.brand ? "!inner" : ""}(slug,name)`,
      { count: "exact" },
    )
    .eq("is_active", true);
  if (f.category) q = q.eq("category.slug", f.category);
  if (f.brand) q = q.eq("brand.slug", f.brand);
  for (const t of terms) q = q.ilike("search", `%${t}%`);

  if (terms.length) {
    // Search: rank products that ARE the thing (name/brand/category) above spec-only matches
    // ("switches" -> network switches before keyboards with a "key switch" spec).
    // ponytail: ranks up to 500 matches in JS; move to a Postgres rank function if the catalogue grows past that
    const { data, error } = await q
      .select(`${COLS},search_primary,category:categories!inner(slug,name,description),brand:brands${f.brand ? "!inner" : ""}(slug,name)`)
      .limit(500);
    if (error) fail("products", error);
    type Row = Product & { search_primary: string | null; category: Product["category"] & { description?: string | null } };
    const rows = (data ?? []) as unknown as Row[];
    // name/sku/brand/category-name hits count most; then category description ("switches" for
    // Networking) and short description ("Tabletop router"); spec-only hits (keyboard "key switch") last.
    const res = terms.map(wordRe);
    const score = (p: Row) => {
      const desc = p.category.description?.toLowerCase() ?? "";
      const short = p.short_description?.toLowerCase() ?? "";
      const primary = p.search_primary ?? "";
      return res.reduce((s, re) => s + (re.test(primary) ? 3 : 0) + (re.test(desc) ? 2 : 0) + (re.test(short) ? 1 : 0), 0);
    };
    rows.sort((a, b) => score(b) - score(a) || Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
    const items = rows
      .slice((page - 1) * size, page * size)
      .map(({ search_primary: _, category: { description: __, ...category }, ...p }) => ({ ...p, category }) as Product);
    return paged(items, rows.length, page);
  }

  const { data, count, error } = await q
    .order("featured", { ascending: false })
    .order("name")
    .range((page - 1) * size, page * size - 1);
  if (error) fail("products", error);
  return paged(data as unknown as Product[], count ?? 0, page);
}

function paged(items: Product[], total: number, page: number): ProductPage {
  return { items, total, page, pages: Math.max(1, Math.ceil(total / site.pageSize)) };
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!db) return sampleProducts.find((p) => p.slug === slug) ?? null;
  const { data, error } = await db
    .from("products")
    .select(`${COLS},category:categories!inner(slug,name),brand:brands(slug,name)`)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) fail("product", error);
  return data as unknown as Product | null;
}

export async function getFeatured(limit = 8): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!db) return sampleProducts.filter((p) => p.featured).slice(0, limit);
  const { data, error } = await db
    .from("products")
    .select(`${COLS},category:categories!inner(slug,name),brand:brands(slug,name)`)
    .eq("is_active", true)
    .eq("featured", true)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) fail("featured", error);
  return data as unknown as Product[];
}

export async function getRelated(p: Product, limit = 4): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const { items } = await getProducts({ category: p.category.slug });
  return items.filter((x) => x.slug !== p.slug).slice(0, limit);
}

/** For sitemap + generateStaticParams. */
export async function getProductIndex(): Promise<{ slug: string; updated_at: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  if (!db) return sampleProducts.map(({ slug, updated_at }) => ({ slug, updated_at }));
  // ponytail: single 10k-row page; switch to generateSitemaps() chunks past ~10k products
  const { data, error } = await db
    .from("products")
    .select("slug,updated_at")
    .eq("is_active", true)
    .order("updated_at", { ascending: false })
    .limit(10000);
  if (error) fail("product index", error);
  return data;
}

/** One cover image per category (from its products) for the home page cards. */
export async function getCategoryCovers(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  const covers: Record<string, string> = {};
  if (!db) {
    for (const p of sampleProducts) if (p.images[0] && !covers[p.category.slug]) covers[p.category.slug] = p.images[0];
    return covers;
  }
  const { data, error } = await db
    .from("products")
    .select("images,featured,category:categories!inner(slug)")
    .eq("is_active", true)
    .neq("images", "{}")
    .order("featured", { ascending: false })
    .limit(1000);
  if (error) fail("category covers", error);
  for (const p of (data ?? []) as unknown as { images: string[]; category: { slug: string } }[])
    if (p.images[0] && !covers[p.category.slug]) covers[p.category.slug] = p.images[0];
  return covers;
}
