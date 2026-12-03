// Small server components shared across pages.
import { PackageSearch } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import type { Product } from "@/lib/types";
import { QuoteButton } from "./QuoteButton";

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // escape "<" so product text can never close the script tag
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function ProductImage({ product, sizes, priority }: { product: Product; sizes: string; priority?: boolean }) {
  const src = product.images[0];
  if (src)
    return (
      <Image
        src={src}
        alt={product.name}
        fill
        sizes={sizes}
        priority={priority}
        className="object-contain p-4"
      />
    );
  return (
    <div aria-hidden className="absolute inset-0 grid place-items-center text-slate-300">
      <PackageSearch className="size-1/3" strokeWidth={1.25} />
    </div>
  );
}

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const href = `/products/${product.slug}`;
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-brand-950/5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-950/10">
      <Link href={href} prefetch tabIndex={-1} aria-hidden className="relative block aspect-square bg-white">
        <ProductImage product={product} sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw" priority={priority} />
      </Link>
      <div className="flex flex-1 flex-col gap-1 border-t border-slate-100 p-4">
        {product.brand && <span className="text-xs font-semibold uppercase tracking-wide text-brand-700">{product.brand.name}</span>}
        <h3 className="line-clamp-2 font-semibold leading-snug text-slate-900">
          <Link href={href} prefetch className="hover:text-brand-700">
            {product.name}
          </Link>
        </h3>
        {product.short_description && <p className="line-clamp-2 text-sm text-slate-600">{product.short_description}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <StockBadge inStock={product.in_stock} />
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <QuoteButton product={{ id: product.id, name: product.name, sku: product.sku }} label="Get Price" className="btn-gold h-9 px-2" />
          <Link href={href} prefetch className="btn-outline h-9 px-2">
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  );
}

export function StockBadge({ inStock }: { inStock: boolean }) {
  return inStock ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
      <span aria-hidden className="size-1.5 rounded-full bg-emerald-600" /> In stock
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800 ring-1 ring-red-200">
      <span aria-hidden className="size-1.5 rounded-full bg-red-600" /> Out of stock
    </span>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href: string }[] }) {
  const all = [{ name: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-slate-600 mb-4">
        <ol className="flex flex-wrap gap-1">
          {all.map((c, i) => (
            <li key={c.href} className="flex gap-1">
              {i > 0 && <span aria-hidden>/</span>}
              {i === all.length - 1 ? (
                <span aria-current="page" className="text-slate-700">{c.name}</span>
              ) : (
                <Link href={c.href} className="hover:text-brand-700">{c.name}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            item: site.url + c.href,
          })),
        }}
      />
    </>
  );
}

export function waLink(text = `Hi ${site.name}, I'd like a price quote.`) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function WhatsAppIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41" />
    </svg>
  );
}
