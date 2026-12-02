import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { deleteLead, updateLead } from "@/app/admin/actions";
import { AdminForm, ConfirmSubmit, Field, Submit } from "@/components/admin/forms";
import { FormSelect } from "@/components/FormSelect";
import { customerWa, formatDate, PageHeader, StatusPill } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";
import { LEAD_STATUSES } from "@/lib/admin-forms";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Lead" };

export default async function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  const { sb } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: l } = await sb.from("leads").select("*").eq("id", id).maybeSingle();
  if (!l) notFound();

  const { data: product } = l.product_id
    ? await sb.from("products").select("slug").eq("id", l.product_id).maybeSingle()
    : { data: null };
  const reply = `Hi ${l.name}, thank you for contacting ${site.name}${l.product_name ? ` about ${l.product_name} (qty ${l.quantity})` : ""}. `;

  return (
    <>
      <PageHeader title={`Lead: ${l.name}`}>
        <Link href="/admin/leads" className="btn-outline">← All leads</Link>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-3">
        <dl className="lg:col-span-2 grid grid-cols-[8rem_1fr] gap-x-4 gap-y-3 rounded-xl border border-slate-200 bg-white p-5 text-sm">
          <dt className="text-slate-600">Received</dt><dd>{formatDate(l.created_at)}</dd>
          <dt className="text-slate-600">Status</dt><dd><StatusPill status={l.status} /></dd>
          <dt className="text-slate-600">Name</dt><dd className="font-medium">{l.name}</dd>
          <dt className="text-slate-600">Phone</dt>
          <dd className="flex flex-wrap gap-3">
            <span>{l.phone}</span>
            <a href={`tel:${l.phone}`} className="text-brand-700 hover:underline">Call</a>
          </dd>
          <dt className="text-slate-600">Product</dt>
          <dd>
            {l.product_name ?? <em className="text-slate-600">General enquiry</em>}
            {product && <> · <Link href={`/products/${product.slug}`} target="_blank" className="text-brand-700 hover:underline">view</Link></>}
            {l.product_id && <> · <Link href={`/admin/products/${l.product_id}`} className="text-brand-700 hover:underline">edit</Link></>}
          </dd>
          <dt className="text-slate-600">Quantity</dt><dd>{l.quantity}</dd>
          <dt className="text-slate-600">Message</dt><dd className="whitespace-pre-line">{l.message || "—"}</dd>
          <dt className="text-slate-600">Page</dt><dd className="break-all">{l.source_url || "—"}</dd>
          <dt className="text-slate-600">Ref</dt><dd className="font-mono">{String(l.id).slice(0, 8).toUpperCase()}</dd>
          {l.updated_at && <><dt className="text-slate-600">Updated</dt><dd>{formatDate(l.updated_at)}</dd></>}
        </dl>

        <div className="space-y-4">
          <a href={customerWa(l.phone, reply)} target="_blank" rel="noopener" className="btn-wa w-full py-3">Reply on WhatsApp</a>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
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
              <Field name="notes" label="Internal notes">
                <textarea name="notes" rows={5} maxLength={4000} defaultValue={l.notes ?? ""} placeholder="Quoted Rs …, follow up Friday" className="input" />
              </Field>
              <Submit className="btn-primary w-full">Save</Submit>
            </AdminForm>
          </div>
          <form action={deleteLead}>
            <input type="hidden" name="id" value={l.id} />
            <ConfirmSubmit message="Delete this lead permanently?" className="btn-outline w-full text-red-700">Delete lead</ConfirmSubmit>
          </form>
        </div>
      </div>
    </>
  );
}
