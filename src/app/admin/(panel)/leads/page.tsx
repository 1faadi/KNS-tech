import Link from "next/link";
import { setLeadStatus } from "@/app/admin/actions";
import { FormSelect } from "@/components/FormSelect";
import { customerWa, Flash, formatDate, one, PageHeader, Pager, qs, tbl } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, requireAdmin } from "@/lib/admin";
import { LEAD_STATUSES, safeFilterTerm } from "@/lib/admin-forms";
import { parsePage } from "@/lib/lead";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Leads" };

export default async function LeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  const { sb } = await requireAdmin();
  const sp = await searchParams;
  const status = LEAD_STATUSES.find((s) => s === one(sp.status));
  const q = safeFilterTerm(one(sp.q));
  const page = parsePage(sp.page);

  let query = sb
    .from("leads")
    .select("id,created_at,name,phone,product_id,product_name,quantity,status,notes", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,product_name.ilike.%${q}%`);
  const { data: leads, count, error } = await query;
  if (error) throw new Error(error.message);
  const pages = Math.max(1, Math.ceil((count ?? 0) / ADMIN_PAGE_SIZE));
  const href = (p: number, s = status as string | undefined) => qs("/admin/leads", { status: s, q, page: p });

  return (
    <>
      <PageHeader title="Leads">
        <a href={qs("/admin/leads/export", { status, q })} className="btn-outline">Export CSV</a>
      </PageHeader>
      <Flash sp={sp} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-1">
          {[undefined, ...LEAD_STATUSES].map((s) => (
            <Link
              key={s ?? "all"}
              href={href(1, s)}
              aria-current={s === status ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-sm capitalize ${s === status ? "bg-brand-700 text-white" : "bg-white border border-slate-200 hover:bg-slate-50"}`}
            >
              {s ?? "All"}
            </Link>
          ))}
        </nav>
        <form action="/admin/leads" className="ml-auto flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input type="search" name="q" defaultValue={q} placeholder="Name, phone, product…" aria-label="Search leads" className="input py-1.5" />
          <button className="btn-outline">Search</button>
        </form>
      </div>

      <p className="mb-2 text-sm text-slate-600">{count ?? 0} lead{count === 1 ? "" : "s"}</p>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>When</th>
              <th className={tbl.th}>Customer</th>
              <th className={tbl.th}>Product</th>
              <th className={tbl.th}>Qty</th>
              <th className={tbl.th}>Status</th>
              <th className={tbl.th}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {(leads ?? []).map((l) => (
              <tr key={l.id}>
                <td className={`${tbl.td} whitespace-nowrap`}>{formatDate(l.created_at)}</td>
                <td className={tbl.td}>
                  <div className="font-medium">{l.name}</div>
                  <a href={customerWa(l.phone)} target="_blank" rel="noopener" className="text-[#15803d] hover:underline">{l.phone}</a>
                  {l.notes && <div className="mt-1 max-w-xs truncate text-xs text-slate-600" title={l.notes}>📝 {l.notes}</div>}
                </td>
                <td className={tbl.td}>{l.product_name ?? <em className="text-slate-600">General enquiry</em>}</td>
                <td className={tbl.td}>{l.quantity}</td>
                <td className={tbl.td}>
                  <form action={setLeadStatus}>
                    <input type="hidden" name="id" value={l.id} />
                    <FormSelect
                      name="status"
                      ariaLabel={`Status for ${l.name}`}
                      defaultValue={l.status}
                      autoSubmit
                      size="sm"
                      className="w-32 data-[size=sm]:h-8 text-sm"
                      options={LEAD_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
                    />
                  </form>
                </td>
                <td className={tbl.td}>
                  <Link href={`/admin/leads/${l.id}`} className="text-brand-700 hover:underline">Open</Link>
                </td>
              </tr>
            ))}
            {!leads?.length && (
              <tr><td colSpan={6} className={`${tbl.td} py-8 text-center text-slate-600`}>No leads match.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} href={(p) => href(p)} />
    </>
  );
}
