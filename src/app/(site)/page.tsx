import Link from "next/link";
import { site } from "@/config/site";
import { getCategories, getFeatured } from "@/lib/catalog";
import { QuoteButton } from "@/components/QuoteButton";
import { JsonLd, ProductGrid, waLink, WhatsAppIcon } from "@/components/site-ui";

export default async function Home() {
  const [categories, featured] = await Promise.all([getCategories(), getFeatured(8)]);
  return (
    <>
      <section className="bg-gradient-to-br from-brand-800 to-brand-950 text-white">
        <div className="container-x py-14 sm:py-20">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl text-balance">
            IT equipment for business, at today&apos;s best price
          </h1>
          <p className="mt-4 max-w-2xl text-brand-100 text-lg">
            Laptops, desktops, networking, printers and CCTV from Dell, HP, Lenovo, Cisco and more. Genuine stock,
            warranty and special bulk pricing across Pakistan.
          </p>
          <form action="/products" role="search" className="mt-8 flex max-w-xl gap-2">
            <input type="search" name="q" placeholder="What are you looking for?" aria-label="Search products" maxLength={100} className="input text-slate-900" />
            <button className="btn bg-white text-brand-800 hover:bg-brand-50">Search</button>
          </form>
          <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
            <QuoteButton label="Request a bulk quote" className="btn-wa h-11" />
            <a href={waLink()} target="_blank" rel="noopener" className="btn h-11 border border-white/40 text-white hover:bg-white/10">
              <WhatsAppIcon className="size-4" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>

      <section className="container-x py-12" aria-labelledby="cat-h">
        <h2 id="cat-h" className="text-2xl font-bold mb-6">Shop by category</h2>
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} prefetch className="block h-full rounded-xl border border-slate-200 bg-white p-5 hover:border-brand-300 hover:shadow-sm transition">
                <span className="font-semibold">{c.name}</span>
                {c.description && <span className="mt-1 block text-sm text-slate-600 line-clamp-2">{c.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {featured.length > 0 && (
        <section className="container-x pb-12" aria-labelledby="feat-h">
          <div className="flex items-end justify-between mb-6">
            <h2 id="feat-h" className="text-2xl font-bold">Popular products</h2>
            <Link href="/products" className="text-sm font-semibold text-brand-700 hover:underline">View all →</Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}

      <section className="container-x pb-4" aria-labelledby="how-h">
        <h2 id="how-h" className="text-2xl font-bold mb-6">How to get a price</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ["Pick a product", "Browse the catalogue or search by model / SKU."],
            ["Tap “Get Price”", "Enter your name, number and quantity. Takes 10 seconds."],
            ["Get your quote on WhatsApp", "We reply with today’s price, availability and bulk discount."],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-xl bg-white border border-slate-200 p-5">
              <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-brand-800 font-bold">{i + 1}</span>
              <p className="mt-3 font-semibold">{t}</p>
              <p className="text-sm text-slate-600">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: site.name,
          url: site.url,
          potentialAction: {
            "@type": "SearchAction",
            target: `${site.url}/products?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
    </>
  );
}
