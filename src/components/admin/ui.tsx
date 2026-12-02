// Server-safe admin presentation helpers.
import Link from "next/link";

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

/** Flash banner driven by ?saved=1 / ?deleted=1 / ?error=… after redirects. */
export function Flash({ sp }: { sp: SP }) {
  const error = typeof sp.error === "string" ? sp.error : null;
  const msg = sp.saved ? "Saved." : sp.deleted ? "Deleted." : null;
  if (error) return <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  if (msg) return <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{msg}</p>;
  return null;
}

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

export const STATUS_STYLE: Record<string, string> = {
  new: "bg-brand-100 text-brand-800",
  contacted: "bg-amber-100 text-amber-800",
  quoted: "bg-violet-100 text-violet-800",
  won: "bg-emerald-100 text-emerald-800",
  lost: "bg-slate-200 text-slate-700",
  spam: "bg-red-100 text-red-700",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status] ?? ""}`}>{status}</span>;
}

export const tbl = {
  wrap: "relative overflow-x-auto rounded-xl border border-slate-200 bg-white", // relative: contain sr-only/hidden selects
  table: "w-full text-sm",
  th: "px-3 py-2 text-left font-semibold text-slate-600 bg-slate-50 whitespace-nowrap",
  td: "px-3 py-2 align-top border-t border-slate-100",
};

/** wa.me link to a customer's number (local 03xx -> 923xx). */
export function customerWa(phone: string, text?: string) {
  const d = phone.replace(/\D/g, "").replace(/^0(?=3)/, "92");
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
