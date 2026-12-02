import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandForm } from "@/components/admin/TaxonomyForms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Edit brand" };

export default async function EditBrand({ params }: PageProps<"/admin/brands/[id]">) {
  const { sb } = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const { data } = await sb.from("brands").select("id,name,slug").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <>
      <PageHeader title={data.name}>
        <Link href={`/brands/${data.slug}`} target="_blank" className="btn-outline">View on site ↗</Link>
        <Link href="/admin/brands" className="btn-outline">← Brands</Link>
      </PageHeader>
      <div className="rounded-xl border border-slate-200 bg-white p-5 max-w-3xl">
        <BrandForm brand={data} />
      </div>
    </>
  );
}
