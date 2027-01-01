import { ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { deleteBrand } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/forms";
import { brandLogo } from "@/components/BrandGrid";
import { BrandModal } from "@/components/admin/TaxonomyForms";
import { EmptyRow, PageHeader, tbl } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Brands" };

export default async function Brands() {
  const { sb } = await requireAdmin();
  const { data } = await sb.from("brands").select("id,slug,name,logo_url,products(count)").order("name");
  const rows = (data ?? []) as unknown as { id: number; slug: string; name: string; logo_url: string | null; products: { count: number }[] }[];

  return (
    <>
      <PageHeader title="Brands">
        <BrandModal />
      </PageHeader>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Logo</th>
              <th className={tbl.th}>Name</th>
              <th className={tbl.th}>URL</th>
              <th className={tbl.th}>Products</th>
              <th className={`${tbl.th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const n = b.products[0]?.count ?? 0;
              const logo = brandLogo(b);
              return (
                <tr key={b.id} className="hover:bg-slate-50/60">
                  <td className={tbl.td}>
                    <span className="grid h-10 w-24 place-items-center rounded-lg border border-slate-200 bg-white p-1.5">
                      {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail
                        <img src={logo.src} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-xs text-slate-600">None</span>
                      )}
                    </span>
                  </td>
                  <td className={`${tbl.td} font-medium text-slate-900`}>{b.name}</td>
                  <td className={tbl.td}>
                    <a href={`/brands/${b.slug}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-slate-600 hover:text-brand-700 hover:underline">
                      /brands/{b.slug} <ExternalLink className="size-3" aria-hidden />
                    </a>
                  </td>
                  <td className={tbl.td}>
                    <Link prefetch={false} href={`/admin/products?q=${encodeURIComponent(b.name)}`} className="text-brand-700 hover:underline">{n}</Link>
                  </td>
                  <td className={`${tbl.td} text-right`}>
                    <div className="inline-flex items-center gap-1">
                      <BrandModal brand={b} />
                      <ConfirmAction
                        title={`Delete “${b.name}”?`}
                        description={n > 0 ? <>Its <strong>{n} product{n === 1 ? "" : "s"}</strong> stay on the site, just without a brand.</> : <>This can&apos;t be undone.</>}
                        action={deleteBrand.bind(null, b.id)}
                        trigger={
                          <button type="button" aria-label={`Delete ${b.name}`} title="Delete" className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700">
                            <Trash2 className="size-4" />
                          </button>
                        }
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
            {!rows.length && <EmptyRow cols={5}>No brands yet.</EmptyRow>}
          </tbody>
        </table>
      </div>
    </>
  );
}
