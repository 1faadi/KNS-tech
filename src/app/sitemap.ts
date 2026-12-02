import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getBrands, getCategories, getProductIndex } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, brands, products] = await Promise.all([getCategories(), getBrands(), getProductIndex()]);
  const u = (path: string) => site.url + path;
  return [
    { url: u("/"), changeFrequency: "daily", priority: 1 },
    { url: u("/products"), changeFrequency: "daily", priority: 0.8 },
    { url: u("/contact"), changeFrequency: "yearly", priority: 0.5 },
    ...categories.map((c) => ({ url: u(`/category/${c.slug}`), changeFrequency: "weekly" as const, priority: 0.9 })),
    ...brands.map((b) => ({ url: u(`/brands/${b.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: u(`/products/${p.slug}`), lastModified: p.updated_at, priority: 0.8 })),
  ];
}
