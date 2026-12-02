import type { Metadata } from "next";
import { Suspense } from "react";
import { Listing, ListingSkeleton } from "@/components/Listing";
import { Breadcrumbs } from "@/components/site-ui";

export const metadata: Metadata = {
  title: "All Products",
  description: "Browse laptops, desktops, networking, printers, CCTV and accessories. Request the latest price on WhatsApp.",
  // filtered/search variants all canonicalise here; category & brand pages are the indexable landings
  alternates: { canonical: "/products" },
};

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <div className="container-x py-8">
      <Breadcrumbs items={[{ name: "Products", href: "/products" }]} />
      <h1 className="text-3xl font-bold mb-6">All products</h1>
      <Suspense fallback={<ListingSkeleton />}>
        <Listing basePath="/products" searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
