import Link from "next/link";
import { site } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { JsonLd, waLink, WhatsAppIcon } from "@/components/site-ui";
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
            logo: `${site.url}/icon-512.png`,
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
    <header className="sticky top-0 z-30 border-b border-white/10 bg-brand-950 text-white shadow-lg shadow-brand-950/20">
      <div className="container-x flex min-h-[4.25rem] items-center gap-3 py-2 lg:gap-8">
        <Link href="/" className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400" aria-label={`${site.name} home`}>
          <Logo invert compact className="min-[400px]:hidden" />
          <Logo invert className="hidden min-[400px]:inline-flex" />
        </Link>
        <SiteNav categories={categories.map(({ slug, name }) => ({ slug, name }))} waHref={waLink()} />
      </div>
    </header>
  );
}

export async function Footer() {
  const categories = await getCategories();
  return (
    <footer className="mt-16 bg-brand-950 text-white/80">
      <div className="container-x grid gap-8 py-12 sm:grid-cols-3 text-sm">
        <div>
          <Logo tagline invert />
          <p className="mt-4 max-w-xs">{site.tagline}.</p>
        </div>
        <div>
          <p className="mb-3 font-semibold text-white">Categories</p>
          <ul className="space-y-1.5">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="hover:text-gold-300">{c.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <address className="not-italic space-y-1.5">
          <p className="mb-3 font-semibold text-white">Contact</p>
          <p>{site.address}</p>
          {[site.phone, site.phone2].map((p) => (
            <p key={p}><a href={`tel:${p.replace(/[^\d+]/g, "")}`} className="hover:text-gold-300">{p}</a></p>
          ))}
          <p><a href={`mailto:${site.email}`} className="hover:text-gold-300">{site.email}</a></p>
        </address>
      </div>
      <p className="container-x border-t border-white/10 py-4 text-xs text-white/70">
        Prices and stock are subject to supplier confirmation. Product data &amp; images: <a href="https://icecat.biz" rel="nofollow noopener" target="_blank" className="underline hover:text-gold-300">Icecat</a>. © {site.name} · {site.company}
      </p>
    </footer>
  );
}
