import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProduct } from "@/app/admin/actions";
import { ConfirmSubmit } from "@/components/admin/forms";
import { ProductForm, type AdminProduct } from "@/components/admin/ProductForm";
import { Flash, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const { sb } = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [{ data: product }, { data: categories }, { data: brands }, sp] = await Promise.all([
    sb
      .from("products")
      .select("id,name,slug,sku,category_id,brand_id,short_description,description,specs,images,in_stock,featured,is_active")
      .eq("id", id)
      .maybeSingle(),
    sb.from("categories").select("id,name").order("sort_order").order("name"),
    sb.from("brands").select("id,name").order("name"),
    searchParams,
  ]);
  if (!product) notFound();
  const p = product as AdminProduct;

  return (
    <>
      <PageHeader title={p.name}>
        {p.is_active && (
          <Link href={`/products/${p.slug}`} target="_blank" className="btn-outline">View on site ↗</Link>
        )}
        <Link href="/admin/products" className="btn-outline">← Products</Link>
      </PageHeader>
      <Flash sp={sp} />
      {/* key: remount with fresh defaults after each save */}
      <ProductForm key={JSON.stringify(p)} product={p} categories={categories ?? []} brands={brands ?? []} />
      <form action={deleteProduct} className="mt-8 border-t border-slate-200 pt-6">
        <input type="hidden" name="id" value={p.id} />
        <ConfirmSubmit message={`Delete "${p.name}" permanently? Uploaded images are removed too. Tip: untick "Visible" to hide it instead.`}>
          Delete product
        </ConfirmSubmit>
      </form>
    </>
  );
}
