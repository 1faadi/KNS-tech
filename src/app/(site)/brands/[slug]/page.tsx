import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBrands } from "@/lib/catalog";
import { Listing, ListingSkeleton } from "@/components/Listing";
import { Breadcrumbs } from "@/components/site-ui";

const findBrand = async (slug: string) => (await getBrands()).find((b) => b.slug === slug);

export async function generateStaticParams() {
  return (await getBrands()).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: PageProps<"/brands/[slug]">): Promise<Metadata> {
  const b = await findBrand((await params).slug);
  if (!b) return {};
  return {
    title: `${b.name} Products in Pakistan`,
    description: `Genuine ${b.name} products with warranty. Get the latest ${b.name} price and bulk discounts on WhatsApp.`,
    alternates: { canonical: `/brands/${b.slug}` },
  };
}

export default function BrandPage(props: PageProps<"/brands/[slug]">) {
  return (
    <div className="container-x py-8">
      <Suspense fallback={<ListingSkeleton />}>
        <BrandBody {...props} />
      </Suspense>
    </div>
  );
}

async function BrandBody({ params, searchParams }: PageProps<"/brands/[slug]">) {
  const b = await findBrand((await params).slug);
  if (!b) notFound();
  return (
    <>
      <Breadcrumbs items={[{ name: "Products", href: "/products" }, { name: b.name, href: `/brands/${b.slug}` }]} />
      <h1 className="text-3xl font-bold mb-6">{b.name} products</h1>
      <Suspense fallback={<ListingSkeleton />}>
        <Listing basePath={`/brands/${b.slug}`} searchParams={searchParams} fixed={{ brand: b.slug }} />
      </Suspense>
    </>
  );
}
