import Link from "next/link";
import { toggleProduct } from "@/app/admin/actions";
import { FormSelect } from "@/components/FormSelect";
import { Flash, formatDate, one, PageHeader, Pager, qs, tbl } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, requireAdmin } from "@/lib/admin";
import { searchTerms } from "@/lib/lead";
import { parsePage } from "@/lib/lead";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Products" };

const STATUS = { live: ["is_active", true], hidden: ["is_active", false], out: ["in_stock", false], featured: ["featured", true] } as const;

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  const { sb } = await requireAdmin();
  const sp = await searchParams;
  const q = one(sp.q)?.slice(0, 100);
  const category = one(sp.category);
  const status = one(sp.status) as keyof typeof STATUS | undefined;
  const page = parsePage(sp.page);

  let query = sb
    .from("products")
    .select("id,slug,name,sku,images,is_active,featured,in_stock,updated_at,category:categories!inner(slug,name),brand:brands(name)", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (category) query = query.eq("category.slug", category);
  if (status && STATUS[status]) query = query.eq(STATUS[status][0], STATUS[status][1]);
  for (const t of searchTerms(q)) query = query.ilike("search", `%${t}%`);

  const [{ data: rows, count, error }, { data: cats }] = await Promise.all([
    query,
    sb.from("categories").select("slug,name").order("sort_order").order("name"),
  ]);
  if (error) throw new Error(error.message);
  type Row = { id: number; slug: string; name: string; sku: string | null; images: string[]; is_active: boolean; featured: boolean; in_stock: boolean; updated_at: string; category: { name: string }; brand: { name: string } | null };
  const products = (rows ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / ADMIN_PAGE_SIZE));

  return (
    <>
      <PageHeader title="Products">
        <Link href="/admin/products/new" className="btn-primary">+ New product</Link>
      </PageHeader>
      <Flash sp={sp} />
      <form action="/admin/products" className="mb-4 flex flex-wrap gap-2">
        <input type="search" name="q" defaultValue={q} placeholder="Search name, SKU…" aria-label="Search products" className="input flex-1 min-w-48 py-1.5" />
        <div className="w-full sm:w-52">
          <FormSelect
            name="category"
            ariaLabel="Category"
            defaultValue={category ?? ""}
            autoSubmit
            options={[{ value: "", label: "All categories" }, ...(cats ?? []).map((c) => ({ value: c.slug, label: c.name }))]}
          />
        </div>
        <div className="w-full sm:w-44">
          <FormSelect
            name="status"
            ariaLabel="Status"
            defaultValue={status ?? ""}
            autoSubmit
            options={[
              { value: "", label: "Any status" },
              { value: "live", label: "Visible" },
              { value: "hidden", label: "Hidden" },
              { value: "out", label: "Out of stock" },
              { value: "featured", label: "Featured" },
            ]}
          />
        </div>
        <button className="btn-outline">Filter</button>
      </form>

      <p className="mb-2 text-sm text-slate-600">{count ?? 0} product{count === 1 ? "" : "s"}</p>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}><span className="sr-only">Image</span></th>
              <th className={tbl.th}>Product</th>
              <th className={tbl.th}>Category</th>
              <th className={tbl.th}>Visible</th>
              <th className={tbl.th}>Stock</th>
              <th className={tbl.th}>Featured</th>
              <th className={tbl.th}>Updated</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className={p.is_active ? "" : "bg-slate-50"}>
                <td className={tbl.td}>
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail
                    <img src={p.images[0]} alt="" className="size-10 rounded object-contain bg-slate-50" loading="lazy" />
                  ) : (
                    <div className="size-10 rounded bg-slate-100" />
                  )}
                </td>
                <td className={tbl.td}>
                  <Link href={`/admin/products/${p.id}`} className="font-medium text-brand-700 hover:underline">{p.name}</Link>
                  <div className="text-xs text-slate-600">{[p.brand?.name, p.sku].filter(Boolean).join(" · ")}</div>
                </td>
                <td className={tbl.td}>{p.category.name}</td>
                <td className={tbl.td}><Toggle id={p.id} field="is_active" on={p.is_active} label={["Visible", "Hidden"]} name={p.name} /></td>
                <td className={tbl.td}><Toggle id={p.id} field="in_stock" on={p.in_stock} label={["In stock", "On order"]} name={p.name} /></td>
                <td className={tbl.td}><Toggle id={p.id} field="featured" on={p.featured} label={["★ Featured", "—"]} name={p.name} /></td>
                <td className={`${tbl.td} whitespace-nowrap text-slate-600`}>{formatDate(p.updated_at)}</td>
              </tr>
            ))}
            {!products.length && (
              <tr><td colSpan={7} className={`${tbl.td} py-8 text-center text-slate-600`}>No products match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} href={(p) => qs("/admin/products", { q, category, status, page: p })} />
    </>
  );
}

function Toggle({ id, field, on, label, name }: { id: number; field: string; on: boolean; label: [string, string]; name: string }) {
  return (
    <form action={toggleProduct}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(!on)} />
      <button
        aria-label={`${name}: ${on ? label[0] : label[1]} (click to change)`}
        className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${on ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}
      >
        {on ? label[0] : label[1]}
      </button>
    </form>
  );
}
