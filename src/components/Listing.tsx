import Link from "next/link";
import { getBrands, getCategories, getProducts } from "@/lib/catalog";
import { parsePage } from "@/lib/lead";
import type { ProductFilters } from "@/lib/types";
import { FilterBar } from "./FilterBar";
import { QuoteButton } from "./QuoteButton";
import { ProductGrid } from "./site-ui";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/**
 * Product listing with search/filters/pagination.
 * `fixed` pins category or brand (landing pages); the rest come from the query string.
 */
export async function Listing({
  basePath,
  searchParams,
  fixed = {},
}: {
  basePath: string;
  searchParams: Promise<SP>;
  fixed?: Pick<ProductFilters, "category" | "brand">;
}) {
  const sp = await searchParams;
  const filters: ProductFilters = {
    q: one(sp.q)?.slice(0, 100),
    category: fixed.category ?? one(sp.category),
    brand: fixed.brand ?? one(sp.brand),
    page: parsePage(sp.page),
  };
  const [{ items, total, page, pages }, categories, brands] = await Promise.all([
    getProducts(filters),
    getCategories(),
    getBrands(),
  ]);

  const href = (p: number) => {
    const qs = new URLSearchParams();
    if (filters.q) qs.set("q", filters.q);
    if (!fixed.category && filters.category) qs.set("category", filters.category);
    if (!fixed.brand && filters.brand) qs.set("brand", filters.brand);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  return (
    <>
      <FilterBar
        action={basePath}
        q={filters.q}
        category={filters.category}
        brand={filters.brand}
        categories={fixed.category ? undefined : categories}
        brands={fixed.brand ? undefined : brands}
      />
      <p className="text-sm text-slate-600 mb-4" aria-live="polite">
        {total} product{total === 1 ? "" : "s"}
        {filters.q && <> for &ldquo;{filters.q}&rdquo;</>}
      </p>

      {items.length ? (
        <ProductGrid products={items} />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center space-y-3">
          <p className="font-semibold">No products found.</p>
          <p className="text-slate-600">We source most IT equipment on request. Tell us what you need.</p>
          <QuoteButton label="Request a quote" />
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-center gap-2 mt-8">
          {page > 1 && <Link href={href(page - 1)} rel="prev" className="btn-outline">← Prev</Link>}
          <span className="text-sm text-slate-600 px-2">
            Page {page} of {pages}
          </span>
          {page < pages && <Link href={href(page + 1)} rel="next" className="btn-outline">Next →</Link>}
        </nav>
      )}
    </>
  );
}

export function ListingSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="rounded-xl bg-slate-100 aspect-[3/4]" />
      ))}
    </div>
  );
}
