import Image from "next/image";
import Link from "next/link";
import { BRAND_LOGOS } from "@/config/brand-logos";
import { logoAspect } from "@/lib/logo-image";
import type { Brand } from "@/lib/types";

/** Display size giving every logo about the same visual weight, whatever its shape (square HP vs. wide Samsung). */
function fit(aspect: number) {
  const scale = Math.min(1, 150 / Math.sqrt(5200 * aspect), 62 / Math.sqrt(5200 / aspect));
  return { width: Math.round(Math.sqrt(5200 * aspect) * scale), height: Math.round(Math.sqrt(5200 / aspect) * scale) };
}

/** Logo uploaded in the admin, else the one shipped with the site. */
export function brandLogo(b: Brand) {
  return b.logo_url ? { src: b.logo_url, aspect: logoAspect(b.logo_url) ?? 3 } : BRAND_LOGOS[b.slug];
}

/** Brand logos linking to each brand's products. Brands without a logo show their name. */
export function BrandGrid({ brands }: { brands: Brand[] }) {
  return (
    <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-7">
      {brands.map((b) => {
        const logo = brandLogo(b);
        return (
          <li key={b.slug}>
            <Link
              href={`/brands/${b.slug}`}
              className="flex h-24 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md sm:h-28"
            >
              {logo ? (
                <Image src={logo.src} alt={b.name} {...fit(logo.aspect)} unoptimized className="h-auto max-w-full object-contain" />
              ) : (
                <span className="text-center text-lg font-bold text-slate-700">{b.name}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
