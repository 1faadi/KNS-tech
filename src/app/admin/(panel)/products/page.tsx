import { ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { deleteProduct } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/forms";
import { ProductToggle } from "@/components/admin/widgets";
import { FormSelect } from "@/components/FormSelect";
import { EmptyRow, formatDate, one, PageHeader, Pager, qs, tbl } from "@/components/admin/ui";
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
        <Link prefetch={false} href="/admin/products/new" className="btn-primary"><Plus className="size-4" aria-hidden /> New product</Link>
      </PageHeader>
      <Form action="/admin/products" scroll={false} className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <div className="relative col-span-2 sm:min-w-56 sm:flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input type="search" name="q" defaultValue={q} placeholder="Search name, SKU, brand…" aria-label="Search products" className="input h-10 pl-9" />
        </div>
        <div className="sm:w-52">
          <FormSelect
            name="category"
            ariaLabel="Category"
            defaultValue={category ?? ""}
            autoSubmit
            options={[{ value: "", label: "All categories" }, ...(cats ?? []).map((c) => ({ value: c.slug, label: c.name }))]}
          />
        </div>
        <div className="sm:w-44">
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
        <button className="btn-outline col-span-2 h-10 sm:col-span-1">Search</button>
      </Form>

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
              <th className={`${tbl.th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className={p.is_active ? "hover:bg-slate-50/60" : "bg-slate-50"}>
                <td className={tbl.td}>
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail
                    <img src={p.images[0]} alt="" className="size-10 rounded object-contain bg-slate-50" loading="lazy" />
                  ) : (
                    <div className="size-10 rounded bg-slate-100" />
                  )}
                </td>
                <td className={tbl.td}>
                  <Link prefetch={false} href={`/admin/products/${p.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">{p.name}</Link>
                  <div className="text-xs text-slate-600">{[p.brand?.name, p.sku].filter(Boolean).join(" · ")}</div>
                </td>
                <td className={tbl.td}>{p.category.name}</td>
                <td className={tbl.td}><ProductToggle id={p.id} field="is_active" on={p.is_active} labels={["Visible", "Hidden"]} name={p.name} /></td>
                <td className={tbl.td}><ProductToggle id={p.id} field="in_stock" on={p.in_stock} labels={["In stock", "Out of stock"]} name={p.name} /></td>
                <td className={tbl.td}><ProductToggle id={p.id} field="featured" on={p.featured} labels={["★ Featured", "Not featured"]} name={p.name} /></td>
                <td className={`${tbl.td} whitespace-nowrap text-slate-600`}>{formatDate(p.updated_at)}</td>
                <td className={`${tbl.td} text-right`}>
                  <div className="inline-flex items-center gap-1">
                    {p.is_active && (
                      <a href={`/products/${p.slug}`} target="_blank" rel="noopener" aria-label={`View ${p.name} on the website`} title="View on website" className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-brand-700">
                        <ExternalLink className="size-4" />
                      </a>
                    )}
                    <Link prefetch={false} href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`} title="Edit" className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-brand-700">
                      <Pencil className="size-4" />
                    </Link>
                    <ConfirmAction
                      title="Delete this product?"
                      description={<><strong>{p.name}</strong> will be removed from the website and admin. Uploaded images are deleted too. To hide it instead, switch it to Hidden.</>}
                      action={deleteProduct.bind(null, p.id)}
                      trigger={
                        <button type="button" aria-label={`Delete ${p.name}`} title="Delete" className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700">
                          <Trash2 className="size-4" />
                        </button>
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
            {!products.length && <EmptyRow cols={8}>No products match.</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} href={(p) => qs("/admin/products", { q, category, status, page: p })} />
    </>
  );
}
