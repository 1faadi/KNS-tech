// Server-safe admin presentation helpers.
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_STYLE } from "./status";

export { STATUS_STYLE };

const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
export const formatDate = (iso: string) => fmt.format(new Date(iso));

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{title}</h1>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export type SP = Record<string, string | string[] | undefined>;

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center gap-2 text-sm">
      {page > 1 && <Link href={href(page - 1)} className="btn-outline">← Prev</Link>}
      <span className="text-slate-600">Page {page} of {pages}</span>
      {page < pages && <Link href={href(page + 1)} className="btn-outline">Next →</Link>}
    </nav>
  );
}

export function qs(base: string, params: Record<string, string | number | undefined | null>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== "" && !(k === "page" && v === 1)) s.set(k, String(v));
  const q = s.toString();
  return q ? `${base}?${q}` : base;
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export function StatusPill({ status }: { status: string }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${STATUS_STYLE[status] ?? ""}`}>{status}</span>;
}

/** Loading placeholder shaped like an admin page: header, toolbar, table rows. */
export function AdminPageSkeleton({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="animate-in fade-in duration-300">
      <div className="mb-6 flex items-center justify-between">
        <Skeleton className="h-8 w-48 bg-slate-200" />
        <Skeleton className="h-10 w-32 bg-slate-200" />
      </div>
      <div className="mb-4 flex gap-2">
        <Skeleton className="h-10 flex-1 bg-slate-200" />
        <Skeleton className="h-10 w-40 bg-slate-200" />
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex gap-4 border-b border-slate-100 bg-slate-50 px-4 py-3">
          {Array.from({ length: cols }, (_, i) => <Skeleton key={i} className="h-4 flex-1 bg-slate-200" />)}
        </div>
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex items-center gap-4 border-b border-slate-100 px-4 py-4 last:border-0">
            {Array.from({ length: cols }, (_, i) => <Skeleton key={i} className={`h-4 flex-1 bg-slate-100 ${i === 0 ? "max-w-24" : ""}`} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyRow({ cols, children }: { cols: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="border-t border-slate-100 px-3 py-12 text-center text-slate-600">{children}</td>
    </tr>
  );
}

export const tbl = {
  wrap: "relative overflow-x-auto rounded-xl border border-slate-200 bg-white", // relative: contain sr-only/hidden selects
  table: "w-full text-sm",
  th: "px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 bg-slate-50 whitespace-nowrap",
  td: "px-3 py-3 align-middle border-t border-slate-100",
};

/** wa.me link to a customer's number (local 03xx -> 923xx). */
export function customerWa(phone: string, text?: string) {
  const d = phone.replace(/\D/g, "").replace(/^0(?=3)/, "92");
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
