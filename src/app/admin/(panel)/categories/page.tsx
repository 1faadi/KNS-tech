import Link from "next/link";
import { deleteCategory } from "@/app/admin/actions";
import { CategoryForm } from "@/components/admin/TaxonomyForms";
import { ConfirmSubmit } from "@/components/admin/forms";
import { Flash, PageHeader, tbl } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Categories" };

export default async function Categories({ searchParams }: PageProps<"/admin/categories">) {
  const { sb } = await requireAdmin();
  const [{ data }, sp] = await Promise.all([
    sb.from("categories").select("id,slug,name,description,sort_order,products(count)").order("sort_order").order("name"),
    searchParams,
  ]);
  const rows = (data ?? []) as unknown as { id: number; slug: string; name: string; description: string | null; sort_order: number; products: { count: number }[] }[];

  return (
    <>
      <PageHeader title="Categories" />
      <Flash sp={sp} />
      <details className="mb-6 rounded-xl border border-slate-200 bg-white p-5" open={rows.length === 0}>
        <summary className="cursor-pointer font-semibold">+ New category</summary>
        <div className="pt-4"><CategoryForm /></div>
      </details>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Order</th>
              <th className={tbl.th}>Name</th>
              <th className={tbl.th}>URL</th>
              <th className={tbl.th}>Products</th>
              <th className={tbl.th}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className={tbl.td}>{c.sort_order}</td>
                <td className={tbl.td}>
                  <Link href={`/admin/categories/${c.id}`} className="font-medium text-brand-700 hover:underline">{c.name}</Link>
                  {c.description && <div className="text-xs text-slate-600 line-clamp-1">{c.description}</div>}
                </td>
                <td className={tbl.td}><Link href={`/category/${c.slug}`} target="_blank" className="text-slate-600 hover:underline">/category/{c.slug}</Link></td>
                <td className={tbl.td}><Link href={`/admin/products?category=${c.slug}`} className="hover:underline">{c.products[0]?.count ?? 0}</Link></td>
                <td className={tbl.td}>
                  <form action={deleteCategory}>
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmSubmit message={`Delete category "${c.name}"?`} className="text-sm text-red-700 hover:underline">Delete</ConfirmSubmit>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
