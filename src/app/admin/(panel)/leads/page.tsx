import { Download, Eye, Search, StickyNote, Trash2 } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { deleteLead } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/forms";
import { customerWa, EmptyRow, formatDate, one, PageHeader, Pager, qs, tbl } from "@/components/admin/ui";
import { LeadStatusSelect } from "@/components/admin/widgets";
import { ADMIN_PAGE_SIZE, requireAdmin } from "@/lib/admin";
import { LEAD_STATUSES, safeFilterTerm, type LeadStatus } from "@/lib/admin-forms";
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
    .select("id,created_at,name,phone,product_id,product_name,quantity,status,notes,message", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%,product_name.ilike.%${q}%,notes.ilike.%${q}%`);
  const { data: leads, count, error } = await query;
  if (error) throw new Error(error.message);
  const pages = Math.max(1, Math.ceil((count ?? 0) / ADMIN_PAGE_SIZE));
  const href = (p: number, s = status as string | undefined) => qs("/admin/leads", { status: s, q, page: p });

  return (
    <>
      <PageHeader title="Leads">
        <a href={qs("/admin/leads/export", { status, q })} className="btn-outline">
          <Download className="size-4" aria-hidden /> Export CSV
        </a>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <nav aria-label="Filter by status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:pb-0">
          {[undefined, ...LEAD_STATUSES].map((s) => (
            <Link
              key={s ?? "all"}
              href={href(1, s)}
              scroll={false}
              aria-current={s === status ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm capitalize transition-colors ${s === status ? "bg-brand-700 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
            >
              {s ?? "All"}
            </Link>
          ))}
        </nav>
        <Form action="/admin/leads" scroll={false} className="flex gap-2 lg:ml-auto">
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative flex-1 lg:w-72">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <input type="search" name="q" defaultValue={q} placeholder="Name, phone, product, notes…" aria-label="Search leads" className="input h-10 pl-9" />
          </div>
          <button className="btn-outline h-10">Search</button>
        </Form>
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
              <th className={tbl.th}>Notes</th>
              <th className={`${tbl.th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(leads ?? []).map((l) => (
              <tr key={l.id} className="hover:bg-slate-50/60">
                <td className={`${tbl.td} whitespace-nowrap text-slate-600`}>{formatDate(l.created_at)}</td>
                <td className={tbl.td}>
                  <Link prefetch={false} href={`/admin/leads/${l.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">{l.name}</Link>
                  <a href={customerWa(l.phone)} target="_blank" rel="noopener" className="block text-[#15803d] hover:underline">{l.phone}</a>
                </td>
                <td className={`${tbl.td} max-w-56`}>
                  <span className="line-clamp-2">{l.product_name ?? <em className="text-slate-600">General enquiry</em>}</span>
                </td>
                <td className={tbl.td}>{l.quantity}</td>
                <td className={tbl.td}>
                  <LeadStatusSelect id={l.id} status={l.status as LeadStatus} name={l.name} />
                </td>
                <td className={`${tbl.td} max-w-64`}>
                  {l.notes ? (
                    <span className="flex items-start gap-1.5 text-slate-700" title={l.notes}>
                      <StickyNote className="mt-0.5 size-3.5 shrink-0 text-amber-600" aria-hidden />
                      <span className="line-clamp-2 whitespace-pre-line">{l.notes}</span>
                    </span>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className={`${tbl.td} text-right`}>
                  <div className="inline-flex items-center gap-1">
                    <Link prefetch={false} href={`/admin/leads/${l.id}`} aria-label={`Open lead ${l.name}`} className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-brand-700">
                      <Eye className="size-4" />
                    </Link>
                    <ConfirmAction
                      title="Delete this lead?"
                      description={<>The enquiry from <strong>{l.name}</strong> will be permanently deleted. This can&apos;t be undone.</>}
                      action={deleteLead.bind(null, l.id)}
                      trigger={
                        <button type="button" aria-label={`Delete lead ${l.name}`} className="grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700">
                          <Trash2 className="size-4" />
                        </button>
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
            {!leads?.length && <EmptyRow cols={7}>No leads match.</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} href={(p) => href(p)} />
    </>
  );
}
