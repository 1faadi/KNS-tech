import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const { sb } = await requireAdmin();
  const [{ data: categories }, { data: brands }] = await Promise.all([
    sb.from("categories").select("id,name").order("sort_order").order("name"),
    sb.from("brands").select("id,name").order("name"),
  ]);
  return (
    <>
      <PageHeader title="New product">
        <Link href="/admin/products" className="btn-outline">← Products</Link>
      </PageHeader>
      {!categories?.length ? (
        <p className="rounded-lg bg-amber-50 p-4 text-amber-800">
          Create a <Link href="/admin/categories" className="underline">category</Link> first.
        </p>
      ) : (
        <ProductForm categories={categories} brands={brands ?? []} />
      )}
    </>
  );
}
