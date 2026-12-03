import { ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { deleteCategory } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/forms";
import { CategoryModal } from "@/components/admin/TaxonomyForms";
import { EmptyRow, PageHeader, tbl } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Categories" };

export default async function Categories() {
  const { sb } = await requireAdmin();
  const { data } = await sb
    .from("categories")
    .select("id,slug,name,description,intro,sort_order,products(count)")
    .order("sort_order")
    .order("name");
  const rows = (data ?? []) as unknown as {
    id: number; slug: string; name: string; description: string | null; intro: string | null; sort_order: number; products: { count: number }[];
  }[];

  return (
    <>
      <PageHeader title="Categories">
        <CategoryModal />
      </PageHeader>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Order</th>
              <th className={tbl.th}>Name</th>
              <th className={tbl.th}>URL</th>
              <th className={tbl.th}>Products</th>
              <th className={`${tbl.th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const n = c.products[0]?.count ?? 0;
              return (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <td className={`${tbl.td} text-slate-600`}>{c.sort_order}</td>
                  <td className={tbl.td}>
                    <div className="font-medium text-slate-900">{c.name}</div>
                    {c.description && <div className="line-clamp-1 text-xs text-slate-600">{c.description}</div>}
                  </td>
                  <td className={tbl.td}>
                    <a href={`/category/${c.slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-slate-600 hover:text-brand-700 hover:underline">
                      /category/{c.slug} <ExternalLink className="size-3" aria-hidden />
                    </a>
                  </td>
                  <td className={tbl.td}>
                    <Link prefetch={false} href={`/admin/products?category=${c.slug}`} className="text-brand-700 hover:underline">{n}</Link>
                  </td>
                  <td className={`${tbl.td} text-right`}>
                    <div className="inline-flex items-center gap-1">
                      <CategoryModal category={c} />
                      <ConfirmAction
                        title={`Delete “${c.name}”?`}
                        description={
                          n > 0 ? (
                            <>This category still has <strong>{n} product{n === 1 ? "" : "s"}</strong>. Move or delete them first, or deleting will be refused.</>
                          ) : (
                            <>The category and its page will be removed. This can&apos;t be undone.</>
                          )
                        }
                        action={deleteCategory.bind(null, c.id)}
                        trigger={
                          <button type="button" aria-label={`Delete ${c.name}`} title="Delete" className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700">
                            <Trash2 className="size-4" />
                          </button>
                        }
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
            {!rows.length && <EmptyRow cols={5}>No categories yet. Create your first one.</EmptyRow>}
          </tbody>
        </table>
      </div>
    </>
  );
}
