import { ArrowRight, BadgeCheck, Building2, Clock, Headphones, PackageSearch, ShieldCheck, Tags, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import { getBrands, getCategories, getCategoryCovers, getFeatured } from "@/lib/catalog";
import { QuoteButton } from "@/components/QuoteButton";
import { SearchBox } from "@/components/SearchBox";
import { JsonLd, ProductGrid, waLink, WhatsAppIcon } from "@/components/site-ui";

const TRUST = [
  { icon: ShieldCheck, title: "Genuine products", text: "with warranty" },
  { icon: Tags, title: "Competitive", text: "bulk pricing" },
  { icon: Clock, title: "Fast response", text: "on WhatsApp" },
  { icon: Truck, title: "Nationwide", text: "delivery" },
];

const WHY = [
  { icon: PackageSearch, title: "On-demand sourcing", text: "Can't find it in the catalogue? We source it from our supplier network." },
  { icon: BadgeCheck, title: "Verified products", text: "100% genuine stock with manufacturer or supplier warranty." },
  { icon: Building2, title: "Bulk & corporate orders", text: "Special pricing for offices, schools, institutions and government." },
  { icon: Headphones, title: "Dedicated support", text: "Our team helps you choose before you buy and supports you after." },
];

export default async function Home() {
  const [categories, featured, covers, brands] = await Promise.all([getCategories(), getFeatured(8), getCategoryCovers(), getBrands()]);
  const heroImages = featured.filter((p) => p.images[0]).slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-950 to-slate-950 text-white">
        <div aria-hidden className="absolute inset-0 opacity-40 [background:radial-gradient(60%_60%_at_85%_30%,rgba(173,116,189,0.45),transparent)]" />
        <div className="container-x relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-200">Your trusted IT procurement partner</p>
            <h1 className="mt-3 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
              Latest technology.
              <span className="block text-brand-200">Best prices. Guaranteed.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">
              Genuine IT hardware for businesses and individuals: laptops, desktops, networking, printers, CCTV and more.
              Get a quick quotation on WhatsApp and let us handle the rest.
            </p>
            <SearchBox className="mt-7 max-w-xl text-slate-900 [&_input]:h-12" placeholder="Search for laptops, desktops, printers, CCTV, networking…" />
            <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
              <QuoteButton label="Request a quote" className="btn-wa h-11" />
              <a href={waLink()} target="_blank" rel="noopener" className="btn h-11 border border-white/40 text-white hover:bg-white/10">
                <WhatsAppIcon className="size-4" /> Chat on WhatsApp
              </a>
            </div>
            <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {TRUST.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10"><Icon className="size-4" aria-hidden /></span>
                  <span className="text-xs leading-tight text-white/85"><span className="block font-semibold text-white">{title}</span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          {heroImages.length >= 2 && (
            <div aria-hidden className="relative hidden lg:block">
              <div className="grid grid-cols-2 gap-4">
                {heroImages.map((p, i) => (
                  <div key={p.id} className={`relative aspect-square rounded-2xl bg-white p-4 shadow-2xl shadow-black/30 ${i % 2 ? "translate-y-8" : ""}`}>
                    <Image src={p.images[0]} alt="" fill sizes="(min-width:1024px) 22vw, 0px" priority={i < 2} className="object-contain p-5" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Categories */}
      <section className="container-x py-14" aria-labelledby="cat-h">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="cat-h" className="text-2xl font-bold sm:text-3xl">Shop by category</h2>
            <p className="mt-1 text-slate-600">Explore our range of IT products and find the right fit for your business.</p>
          </div>
          <Link href="/products" className="hidden shrink-0 text-sm font-semibold text-brand-700 hover:underline sm:inline-flex sm:items-center sm:gap-1">
            View all products <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/category/${c.slug}`}
                prefetch
                className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
              >
                <span className="relative block aspect-[4/3] bg-slate-50">
                  {covers[c.slug] ? (
                    <Image src={covers[c.slug]} alt="" fill sizes="(min-width:1024px) 20vw, (min-width:640px) 33vw, 50vw" className="object-contain p-4 transition-transform duration-300 group-hover:scale-105" />
                  ) : (
                    <PackageSearch aria-hidden className="absolute inset-0 m-auto size-10 text-slate-300" />
                  )}
                </span>
                <span className="flex flex-1 items-start justify-between gap-2 p-4">
                  <span>
                    <span className="block font-semibold text-slate-900">{c.name}</span>
                    {c.description && <span className="mt-1 line-clamp-2 block text-xs text-slate-600">{c.description}</span>}
                  </span>
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-900 text-white transition group-hover:bg-brand-700">
                    <ArrowRight className="size-3.5" aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Why choose */}
      <section className="border-y border-slate-200 bg-white" aria-labelledby="why-h">
        <div className="container-x grid gap-10 py-14 lg:grid-cols-[1fr_3fr]">
          <div>
            <h2 id="why-h" className="text-2xl font-bold sm:text-3xl">Why choose {site.company}?</h2>
            <p className="mt-3 text-slate-600">
              We make IT procurement simple, reliable and cost-effective, whether you need a single laptop or a complete office setup.
            </p>
            <Link href="/contact" className="btn-primary mt-5 h-10">
              Talk to us <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map(({ icon: Icon, title, text }) => (
              <li key={title} className="lg:border-l lg:border-slate-200 lg:pl-6 lg:first:border-0 lg:first:pl-0">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" aria-hidden /></span>
                <p className="mt-3 font-semibold">{title}</p>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="container-x py-14" aria-labelledby="feat-h">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 id="feat-h" className="text-2xl font-bold sm:text-3xl">Featured products</h2>
              <p className="mt-1 text-slate-600">Popular choices. Request a quote for today&apos;s rates.</p>
            </div>
            <Link href="/products" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
              View all <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ProductGrid products={featured} />
        </section>
      )}

      {/* How it works */}
      <section className="container-x pb-14" aria-labelledby="how-h">
        <h2 id="how-h" className="mb-6 text-2xl font-bold sm:text-3xl">How to get a price</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            ["Pick a product", "Browse the catalogue or search by model or SKU."],
            ["Tap “Get Price”", "Enter your name, number and quantity. Takes 10 seconds."],
            ["Get your quote on WhatsApp", "We reply with today’s price, availability and bulk discount."],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-xl border border-slate-200 bg-white p-5">
              <span className="grid size-8 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">{i + 1}</span>
              <p className="mt-3 font-semibold">{t}</p>
              <p className="text-sm text-slate-600">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Brands */}
      {brands.length > 0 && (
        <section className="border-t border-slate-200 bg-white" aria-labelledby="brands-h">
          <div className="container-x py-10">
            <h2 id="brands-h" className="text-lg font-semibold">Our trusted brands</h2>
            <p className="text-sm text-slate-600">Genuine products from leading global brands.</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {brands.map((b) => (
                <li key={b.slug}>
                  <Link href={`/brands/${b.slug}`} className="inline-flex h-10 items-center rounded-full border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800">
                    {b.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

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

