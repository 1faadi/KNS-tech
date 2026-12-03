import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDate, PageHeader, StatusPill, tbl } from "@/components/admin/ui";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Dashboard" };

// request-time read; dashboard is dynamic (behind auth) so this is fine
const daysAgo = (d: number) => new Date(Date.now() - d * 864e5).toISOString();

export default async function Dashboard() {
  const { sb } = await requireAdmin();
  const day = daysAgo(1);
  const week = daysAgo(7);
  const leads = () => sb.from("leads").select("id", { count: "exact", head: true });
  const products = () => sb.from("products").select("id", { count: "exact", head: true });
  const n = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;

  const [newLeads, today, thisWeek, allLeads, active, hidden, outOfStock, recent] = await Promise.all([
    n(leads().eq("status", "new")),
    n(leads().gte("created_at", day)),
    n(leads().gte("created_at", week)),
    n(leads()),
    n(products().eq("is_active", true)),
    n(products().eq("is_active", false)),
    n(products().eq("in_stock", false)),
    sb
      .from("leads")
      .select("id,created_at,name,product_name,quantity,status")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const stats = [
    ["New leads", newLeads, "/admin/leads?status=new"],
    ["Leads (24h)", today, "/admin/leads"],
    ["Leads (7 days)", thisWeek, "/admin/leads"],
    ["All leads", allLeads, "/admin/leads"],
    ["Live products", active, "/admin/products?status=live"],
    ["Hidden products", hidden, "/admin/products?status=hidden"],
    ["Out of stock", outOfStock, "/admin/products?status=out"],
  ] as const;

  return (
    <>
      <PageHeader title="Dashboard">
        <Link prefetch={false} href="/admin/products/new" className="btn-primary">+ New product</Link>
      </PageHeader>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {stats.map(([label, value, href]) => (
          <li key={label}>
            <Link prefetch={false} href={href} className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-300">
              <span className="block text-2xl font-bold">{value}</span>
              <span className="text-sm text-slate-600">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="text-lg font-semibold mb-3">Latest leads</h2>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>When</th>
              <th className={tbl.th}>Name</th>
              <th className={tbl.th}>Product</th>
              <th className={tbl.th}>Qty</th>
              <th className={tbl.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {(recent.data ?? []).map((l) => (
              <tr key={l.id}>
                <td className={tbl.td}>{formatDate(l.created_at)}</td>
                <td className={tbl.td}>
                  <Link prefetch={false} href={`/admin/leads/${l.id}`} className="font-medium text-brand-700 hover:underline">{l.name}</Link>
                </td>
                <td className={tbl.td}>{l.product_name ?? <em className="text-slate-600">General enquiry</em>}</td>
                <td className={tbl.td}>{l.quantity}</td>
                <td className={tbl.td}><StatusPill status={l.status} /></td>
              </tr>
            ))}
            {!recent.data?.length && (
              <tr><td colSpan={5} className={`${tbl.td} py-8 text-center text-slate-600`}>No leads yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
