import Link from "next/link";
import { deleteBrand } from "@/app/admin/actions";
import { BrandForm } from "@/components/admin/TaxonomyForms";
import { ConfirmSubmit } from "@/components/admin/forms";
import { Flash, PageHeader, tbl } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Brands" };

export default async function Brands({ searchParams }: PageProps<"/admin/brands">) {
  const { sb } = await requireAdmin();
  const [{ data }, sp] = await Promise.all([
    sb.from("brands").select("id,slug,name,products(count)").order("name"),
    searchParams,
  ]);
  const rows = (data ?? []) as unknown as { id: number; slug: string; name: string; products: { count: number }[] }[];

  return (
    <>
      <PageHeader title="Brands" />
      <Flash sp={sp} />
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold mb-3">New brand</h2>
        <BrandForm />
      </div>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Name</th>
              <th className={tbl.th}>URL</th>
              <th className={tbl.th}>Products</th>
              <th className={tbl.th}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td className={tbl.td}>
                  <Link href={`/admin/brands/${b.id}`} className="font-medium text-brand-700 hover:underline">{b.name}</Link>
                </td>
                <td className={tbl.td}><Link href={`/brands/${b.slug}`} target="_blank" className="text-slate-600 hover:underline">/brands/{b.slug}</Link></td>
                <td className={tbl.td}>{b.products[0]?.count ?? 0}</td>
                <td className={tbl.td}>
                  <form action={deleteBrand}>
                    <input type="hidden" name="id" value={b.id} />
                    <ConfirmSubmit message={`Delete brand "${b.name}"? Its products stay, without a brand.`} className="text-sm text-red-700 hover:underline">Delete</ConfirmSubmit>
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
