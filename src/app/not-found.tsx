import Link from "next/link";
import { SiteChrome } from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <SiteChrome>
    <div className="container-x py-20 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-slate-600">This product may have been removed or renamed.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/products" className="btn-primary">Browse products</Link>
        <Link href="/contact" className="btn-outline">Request a quote</Link>
      </div>
    </div>
    </SiteChrome>
  );
}
