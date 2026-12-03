import { ArrowLeft, ExternalLink, Phone, StickyNote, Trash2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { site } from "@/config/site";
import { deleteLead, updateLead } from "@/app/admin/actions";
import { AdminForm, ConfirmAction, Field, Submit } from "@/components/admin/forms";
import { FormSelect } from "@/components/FormSelect";
import { WhatsAppIcon } from "@/components/site-ui";
import { customerWa, formatDate, PageHeader, StatusPill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { LEAD_STATUSES } from "@/lib/admin-forms";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Lead" };

export default async function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  const { sb } = await requireAdmin();
  const { id } = await params;
  // A deleted (or mistyped) lead goes back to the table instead of a 404.
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/admin/leads");
  const { data: l } = await sb.from("leads").select("*").eq("id", id).maybeSingle();
  if (!l) redirect("/admin/leads");

  const { data: product } = l.product_id
    ? await sb.from("products").select("slug").eq("id", l.product_id).maybeSingle()
    : { data: null };
  const reply = `Hi ${l.name}, thank you for contacting ${site.name}${l.product_name ? ` about ${l.product_name} (qty ${l.quantity})` : ""}. `;

  return (
    <>
      <PageHeader title={l.name}>
        <Link href="/admin/leads" className="btn-outline"><ArrowLeft className="size-4" aria-hidden /> All leads</Link>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-1 rounded-xl border border-slate-200 bg-white p-5 text-sm sm:grid-cols-[8rem_1fr] sm:gap-y-3">
            <dt className="text-slate-600">Received</dt><dd className="mb-2 sm:mb-0">{formatDate(l.created_at)}</dd>
            <dt className="text-slate-600">Status</dt><dd className="mb-2 sm:mb-0"><StatusPill status={l.status} /></dd>
            <dt className="text-slate-600">Phone</dt>
            <dd className="mb-2 flex flex-wrap items-center gap-3 sm:mb-0">
              <span className="font-medium">{l.phone}</span>
              <a href={`tel:${l.phone}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline"><Phone className="size-3.5" aria-hidden /> Call</a>
            </dd>
            <dt className="text-slate-600">Product</dt>
            <dd className="mb-2 sm:mb-0">
              {l.product_name ?? <em className="text-slate-600">General enquiry</em>}
              {product && (
                <Link href={`/products/${product.slug}`} target="_blank" className="ml-2 inline-flex items-center gap-1 text-brand-700 hover:underline">
                  view on site <ExternalLink className="size-3" aria-hidden />
                </Link>
              )}
            </dd>
            <dt className="text-slate-600">Quantity</dt><dd className="mb-2 sm:mb-0">{l.quantity}</dd>
            <dt className="text-slate-600">Message</dt><dd className="mb-2 whitespace-pre-line sm:mb-0">{l.message || "—"}</dd>
            <dt className="text-slate-600">Page</dt><dd className="mb-2 break-all sm:mb-0">{l.source_url || "—"}</dd>
            <dt className="text-slate-600">Ref</dt><dd className="font-mono">{String(l.id).slice(0, 8).toUpperCase()}</dd>
          </dl>

          <section aria-labelledby="notes-h" className="rounded-xl border border-amber-200 bg-amber-50/60 p-5">
            <h2 id="notes-h" className="flex items-center gap-2 font-semibold text-slate-900">
              <StickyNote className="size-4 text-amber-700" aria-hidden /> Internal notes
            </h2>
            {l.notes ? (
              <>
                <p className="mt-2 whitespace-pre-line text-slate-800">{l.notes}</p>
                {l.updated_at && <p className="mt-3 text-xs text-slate-600">Last updated {formatDate(l.updated_at)}</p>}
              </>
            ) : (
              <p className="mt-2 text-slate-600">No notes yet. Add one on the right.</p>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <a href={customerWa(l.phone, reply)} target="_blank" rel="noopener" className="btn-wa h-11 w-full">
            <WhatsAppIcon className="size-4" /> Reply on WhatsApp
          </a>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-semibold">Update lead</h2>
            <AdminForm action={updateLead}>
              <input type="hidden" name="id" value={l.id} />
              <Field name="status" label="Status">
                <FormSelect
                  name="status"
                  ariaLabel="Status"
                  defaultValue={l.status}
                  options={LEAD_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
                />
              </Field>
              <Field name="notes" label="Internal notes" hint="Only visible to admins.">
                <textarea name="notes" rows={5} maxLength={4000} defaultValue={l.notes ?? ""} placeholder="Quoted Rs …, follow up Friday" className="input" />
              </Field>
              <Submit className="btn-primary h-10 w-full">Save changes</Submit>
            </AdminForm>
          </div>
          <ConfirmAction
            title="Delete this lead?"
            description={<>The enquiry from <strong>{l.name}</strong> will be permanently deleted. This can&apos;t be undone.</>}
            action={deleteLead.bind(null, l.id)}
            trigger={
              <button type="button" className="btn-outline h-10 w-full text-red-700 hover:bg-red-50">
                <Trash2 className="size-4" aria-hidden /> Delete lead
              </button>
            }
          />
        </div>
      </div>
    </>
  );
}
