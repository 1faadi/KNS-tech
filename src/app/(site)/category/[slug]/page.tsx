import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { site } from "@/config/site";
import { getCategories, getCategory } from "@/lib/catalog";
import { Listing, ListingSkeleton } from "@/components/Listing";
import { Breadcrumbs } from "@/components/site-ui";

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const c = await getCategory((await params).slug);
  if (!c) return {};
  const title = `${c.name} Supplier in Pakistan`;
  const description = c.description ?? `Buy ${c.name.toLowerCase()} in Pakistan. Get the latest price and bulk discounts on WhatsApp.`;
  return {
    title,
    description,
    alternates: { canonical: `/category/${c.slug}` },
    openGraph: { title: `${title} | ${site.name}`, description, url: `/category/${c.slug}` },
  };
}

// params are read inside <Suspense> so categories added after the build still render
// (Next serves the shell, then fills in and caches this URL).
export default function CategoryPage(props: PageProps<"/category/[slug]">) {
  return (
    <div className="container-x py-8">
      <Suspense fallback={<ListingSkeleton />}>
        <CategoryBody {...props} />
      </Suspense>
    </div>
  );
}

async function CategoryBody({ params, searchParams }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) notFound();
  return (
    <>
      <Breadcrumbs items={[{ name: "Products", href: "/products" }, { name: c.name, href: `/category/${c.slug}` }]} />
      <h1 className="text-3xl font-bold">{c.name}</h1>
      {(c.intro ?? c.description) && <p className="mt-2 mb-6 max-w-3xl text-slate-600">{c.intro ?? c.description}</p>}
      <Suspense fallback={<ListingSkeleton />}>
        <Listing basePath={`/category/${c.slug}`} searchParams={searchParams} fixed={{ category: c.slug }} />
      </Suspense>
    </>
  );
}
