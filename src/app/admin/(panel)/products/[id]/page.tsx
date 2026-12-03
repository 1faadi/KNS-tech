import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { deleteProduct } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/forms";
import { ProductForm, type AdminProduct } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: PageProps<"/admin/products/[id]">) {
  const { sb } = await requireAdmin();
  const id = Number((await params).id);
  // Deleted / unknown product: back to the table rather than a 404.
  if (!Number.isInteger(id) || id < 1) redirect("/admin/products");
  const [{ data: product }, { data: categories }, { data: brands }] = await Promise.all([
    sb
      .from("products")
      .select("id,name,slug,sku,category_id,brand_id,short_description,description,specs,images,in_stock,featured,is_active")
      .eq("id", id)
      .maybeSingle(),
    sb.from("categories").select("id,name").order("sort_order").order("name"),
    sb.from("brands").select("id,name").order("name"),
  ]);
  if (!product) redirect("/admin/products");
  const p = product as AdminProduct;

  return (
    <>
      <PageHeader title={p.name}>
        {p.is_active && (
          <a href={`/products/${p.slug}`} target="_blank" rel="noopener" className="btn-outline">
            View on site <ExternalLink className="size-4" aria-hidden />
          </a>
        )}
        <ConfirmAction
          title="Delete this product?"
          description={<><strong>{p.name}</strong> will be removed from the website and admin. Uploaded images are deleted too. To hide it instead, untick “Visible on website”.</>}
          action={deleteProduct.bind(null, p.id)}
          trigger={
            <button type="button" className="btn-outline text-red-700 hover:bg-red-50">
              <Trash2 className="size-4" aria-hidden /> Delete
            </button>
          }
        />
        <Link href="/admin/products" className="btn-outline"><ArrowLeft className="size-4" aria-hidden /> Products</Link>
      </PageHeader>
      <ProductForm product={p} categories={categories ?? []} brands={brands ?? []} />
    </>
  );
}
