import Link from "next/link";
import { site } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { JsonLd, waLink, WhatsAppIcon } from "@/components/site-ui";
import { Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { SiteNav } from "@/components/SiteNav";

/** Public site header/footer/WhatsApp float. Used by the (site) layout and the root 404. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn-primary">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <a
          href={waLink()}
          target="_blank"
          rel="noopener"
          aria-label="Chat with us on WhatsApp"
          className="fixed bottom-4 right-4 z-40 grid size-14 place-items-center rounded-full bg-[#15803d] text-white shadow-lg hover:scale-105 transition"
        >
          <WhatsAppIcon className="size-7" />
        </a>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: site.name,
            legalName: site.company,
            alternateName: [site.company, "KNS"],
            slogan: site.slogan,
            logo: `${site.url}/icon.svg`,
            url: site.url,
            email: site.email,
            telephone: [site.phone, site.phone2],
            address: { "@type": "PostalAddress", streetAddress: site.address, addressLocality: site.city, addressCountry: "PK" },
            contactPoint: { "@type": "ContactPoint", telephone: site.phone, contactType: "sales", areaServed: "PK" },
          }}
        />
    </>
  );
}

export async function Header() {
  const categories = await getCategories();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="container-x flex min-h-16 items-center gap-3 py-2 lg:gap-6">
        <Link href="/" className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600" aria-label={`${site.name} home`}>
          <Logo tagline className="hidden sm:inline-flex" />
          <Logo className="sm:hidden" />
        </Link>
        <form action="/products" role="search" className="relative hidden max-w-md flex-1 md:block">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-600" />
          <input type="search" name="q" placeholder="Search laptops, switches, printers…" aria-label="Search products" maxLength={100} className="input h-10 pl-9" />
        </form>
        <SiteNav categories={categories.map(({ slug, name }) => ({ slug, name }))} waHref={waLink()} />
      </div>
    </header>
  );
}

export async function Footer() {
  const categories = await getCategories();
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-x grid gap-8 py-10 sm:grid-cols-3 text-sm">
        <div>
          <Logo tagline />
          <p className="mt-3 text-slate-600">{site.tagline}.</p>
        </div>
        <div>
          <p className="font-semibold mb-2">Categories</p>
          <ul className="space-y-1">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="text-slate-600 hover:text-brand-700">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <address className="not-italic space-y-1 text-slate-600">
          <p className="font-semibold text-slate-900 mb-2">Contact</p>
          <p>{site.address}</p>
          {[site.phone, site.phone2].map((p) => (
            <p key={p}><a href={`tel:${p.replace(/[^\d+]/g, "")}`} className="hover:text-brand-700">{p}</a></p>
          ))}
          <p><a href={`mailto:${site.email}`} className="hover:text-brand-700">{site.email}</a></p>
        </address>
      </div>
      <p className="container-x border-t border-slate-100 py-4 text-xs text-slate-600">
        Prices and stock are subject to supplier confirmation. Product data &amp; images: <a href="https://icecat.biz" rel="nofollow noopener" target="_blank" className="underline hover:text-brand-700">Icecat</a>. © {site.name} · {site.company}
      </p>
    </footer>
  );
}
