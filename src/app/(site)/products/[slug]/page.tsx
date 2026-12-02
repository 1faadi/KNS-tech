import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site } from "@/config/site";
import { getProduct, getProductIndex, getRelated } from "@/lib/catalog";
import { QuoteButton } from "@/components/QuoteButton";
import { Breadcrumbs, JsonLd, ProductGrid, ProductImage, StockBadge, waLink, WhatsAppIcon } from "@/components/site-ui";

// Unlisted slugs wait for a full static render, so unknown ones get a real 404 (not a 200 shell).
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  // ponytail: prerender newest 500; the rest render on first visit and are cached after
  const index = await getProductIndex();
  return index.length ? index.slice(0, 500).map(({ slug }) => ({ slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const title = `${p.name}${p.sku ? ` (${p.sku})` : ""} Price in Pakistan`;
  const description =
    (p.short_description ? `${p.short_description}. ` : "") +
    `Get the latest ${p.name} price, availability and bulk discount on WhatsApp.`;
  return {
    title,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: {
      title,
      description,
      url: `/products/${p.slug}`,
      images: p.images[0] ? [{ url: p.images[0], alt: p.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const related = await getRelated(p);
  const specs = Object.entries(p.specs ?? {});
  const quoteProduct = { id: p.id, name: p.name, sku: p.sku };

  return (
    <div className="container-x py-8">
      <Breadcrumbs
        items={[
          { name: "Products", href: "/products" },
          { name: p.category.name, href: `/category/${p.category.slug}` },
          { name: p.name, href: `/products/${p.slug}` },
        ]}
      />

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <div className="relative aspect-square rounded-2xl border border-slate-200 bg-white">
            <ProductImage product={p} sizes="(min-width:768px) 50vw, 100vw" priority />
          </div>
          {p.images.length > 1 && (
            <ul className="grid grid-cols-4 gap-2">
              {p.images.slice(1, 9).map((src, i) => (
                <li key={src} className="relative aspect-square rounded-lg border border-slate-200 bg-white">
                  <Image src={src} alt={`${p.name} image ${i + 2}`} fill sizes="12vw" className="object-contain p-2" />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          {p.brand && (
            <Link href={`/brands/${p.brand.slug}`} className="text-sm font-semibold uppercase tracking-wide text-brand-700 hover:underline">
              {p.brand.name}
            </Link>
          )}
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold">{p.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            {p.sku && <span>SKU: {p.sku}</span>}
            <StockBadge inStock={p.in_stock} />
          </div>
          {p.short_description && <p className="mt-4 text-slate-700">{p.short_description}</p>}

          <div className="mt-6 rounded-xl border border-brand-100 bg-brand-50 p-5">
            <p className="font-semibold">Price on request</p>
            <p className="text-sm text-slate-600">
              Prices change daily. Get today&apos;s price and a special discount for bulk orders.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <QuoteButton product={quoteProduct} label="Get Latest Price & Discount" className="btn-primary flex-1 py-3" />
              <a
                href={waLink(`Hi, I'm interested in ${p.name}${p.sku ? ` (${p.sku})` : ""}. Please share the latest price.\n${site.url}/products/${p.slug}`)}
                target="_blank"
                rel="noopener"
                className="btn-wa py-3"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp
              </a>
            </div>
          </div>

          {specs.length > 0 && (
            <section className="mt-8" aria-labelledby="spec-h">
              <h2 id="spec-h" className="text-lg font-semibold mb-2">Specifications</h2>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-200">
                  {specs.map(([k, v]) => (
                    <tr key={k}>
                      <th scope="row" className="py-2 pr-4 text-left font-medium text-slate-600 w-1/3">{k}</th>
                      <td className="py-2">{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </div>

      {p.description && (
        <section className="mt-10 max-w-3xl" aria-labelledby="desc-h">
          <h2 id="desc-h" className="text-xl font-semibold mb-3">Description</h2>
          <div className="whitespace-pre-line text-slate-700 leading-relaxed">{p.description}</div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-12" aria-labelledby="rel-h">
          <h2 id="rel-h" className="text-xl font-semibold mb-4">Related products</h2>
          <ProductGrid products={related} />
        </section>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          sku: p.sku ?? undefined,
          mpn: p.sku ?? undefined,
          description: p.short_description ?? p.description ?? undefined,
          image: p.images.length ? p.images : undefined,
          brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
          category: p.category.name,
          url: `${site.url}/products/${p.slug}`,
          additionalProperty: specs.map(([name, value]) => ({ "@type": "PropertyValue", name, value: String(value) })),
        }}
      />
    </div>
  );
}
