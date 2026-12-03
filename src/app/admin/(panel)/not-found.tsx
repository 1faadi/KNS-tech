import Link from "next/link";

/** Admin-styled 404: keeps the admin sidebar and links back into the admin, not the shop. */
export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="text-2xl font-bold">Not found</h1>
      <p className="mt-2 text-slate-600">This item doesn&apos;t exist anymore. It may have been deleted.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href="/admin" className="btn-primary">Dashboard</Link>
        <Link href="/admin/leads" className="btn-outline">Leads</Link>
        <Link href="/admin/products" className="btn-outline">Products</Link>
      </div>
    </div>
  );
}
