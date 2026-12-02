import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryForm } from "@/components/admin/TaxonomyForms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Edit category" };

export default async function EditCategory({ params }: PageProps<"/admin/categories/[id]">) {
  const { sb } = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const { data } = await sb.from("categories").select("id,name,slug,description,intro,sort_order").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <>
      <PageHeader title={data.name}>
        <Link href={`/category/${data.slug}`} target="_blank" className="btn-outline">View on site ↗</Link>
        <Link href="/admin/categories" className="btn-outline">← Categories</Link>
      </PageHeader>
      <div className="rounded-xl border border-slate-200 bg-white p-5 max-w-3xl">
        <CategoryForm category={data} />
      </div>
    </>
  );
}
