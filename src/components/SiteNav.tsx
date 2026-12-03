"use client";

import { ChevronDown, Menu, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { QuoteButton } from "./QuoteButton";
import { SearchBox } from "./SearchBox";
import { WhatsAppIcon } from "./site-ui";

type Cat = { slug: string; name: string };
const navLink =
  "relative px-1 py-2 text-sm font-medium text-white/85 transition-colors hover:text-white after:absolute after:inset-x-1 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold-400 after:opacity-0 after:transition-opacity hover:after:opacity-60 data-[active=true]:text-white data-[active=true]:after:opacity-100";
const iconBtn = "grid size-10 place-items-center rounded-lg text-white/90 transition hover:bg-white/10 hover:text-white";

/** Navy header nav. Desktop: links + Products dropdown + search + CTAs. Mobile: search + menu Sheet. */
export function SiteNav({ categories, waHref }: { categories: Cat[]; waHref: string }) {
  return (
    <>
      <nav aria-label="Main" className="mx-auto hidden items-center gap-6 lg:flex">
        {/* usePathname would block prerendering of dynamic routes outside Suspense */}
        <Suspense fallback={<NavLinks categories={categories} path="" />}>
          <ActiveNavLinks categories={categories} />
        </Suspense>
      </nav>

      <div className="ml-auto flex items-center gap-1 sm:gap-2 lg:ml-0">
        <Sheet>
          <SheetTrigger aria-label="Open search" className={iconBtn}>
            <Search className="size-5" />
          </SheetTrigger>
          <SheetContent side="top" className="bg-white p-0">
            <SheetHeader className="container-x py-5">
              <SheetTitle className="text-base">Search products</SheetTitle>
              <SheetDescription className="sr-only">Type a product, model or brand</SheetDescription>
              <SearchBox autoFocus withButton className="[&_input]:h-12" placeholder="Search for laptops, desktops, printers, CCTV, networking…" />
            </SheetHeader>
          </SheetContent>
        </Sheet>
        <QuoteButton label="Request a Quote" className="btn-gold hidden h-10 sm:inline-flex" />
        <a href={waHref} target="_blank" rel="noopener" className="btn-wa hidden h-10 lg:inline-flex">
          <WhatsAppIcon className="size-4" /> WhatsApp Us
        </a>

        <Sheet>
          <SheetTrigger aria-label="Open menu" className={cn(iconBtn, "lg:hidden")}>
            <Menu className="size-6" />
          </SheetTrigger>
          <SheetContent side="right" className="w-[85vw] max-w-sm overflow-y-auto bg-white p-0">
            <SheetHeader className="border-b border-slate-200 p-4">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <Logo tagline />
            </SheetHeader>
            <nav aria-label="Mobile" className="flex flex-col px-2 pb-6">
              {[
                ["/", "Home"],
                ["/products", "All products"],
              ].map(([href, label]) => (
                <SheetClose asChild key={href}>
                  <Link href={href} className="rounded-lg px-3 py-3 text-base font-medium text-slate-800 hover:bg-brand-50">{label}</Link>
                </SheetClose>
              ))}
              <p className="px-3 pt-4 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-600">Categories</p>
              {categories.map((c) => (
                <SheetClose asChild key={c.slug}>
                  <Link href={`/category/${c.slug}`} className="rounded-lg px-3 py-2.5 text-[15px] text-slate-700 hover:bg-brand-50">{c.name}</Link>
                </SheetClose>
              ))}
              <SheetClose asChild>
                <Link href="/contact" className="mt-3 rounded-lg px-3 py-3 text-base font-medium text-slate-800 hover:bg-brand-50">Contact / bulk quote</Link>
              </SheetClose>
              <a href={waHref} target="_blank" rel="noopener" className="btn-wa mx-3 mt-4 h-11">
                <WhatsAppIcon className="size-5" /> Chat on WhatsApp
              </a>
              <a href={`tel:${site.phone.replace(/[^\d+]/g, "")}`} className="px-3 py-3 text-center text-sm font-medium text-slate-700">Call {site.phone}</a>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}

function ActiveNavLinks({ categories }: { categories: Cat[] }) {
  return <NavLinks categories={categories} path={usePathname()} />;
}

function NavLinks({ categories, path }: { categories: Cat[]; path: string }) {
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <Link href="/" className={navLink} data-active={active("/")}>Home</Link>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          className={cn(navLink, "inline-flex items-center gap-1 outline-none")}
          data-active={active("/products") || active("/category")}
        >
          Products <ChevronDown aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60 bg-white p-1">
          {categories.map((c) => (
            <DropdownMenuItem key={c.slug} asChild className="cursor-pointer px-3 py-2 text-sm focus:bg-brand-50 focus:text-brand-900">
              <Link href={`/category/${c.slug}`}>{c.name}</Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild className="cursor-pointer px-3 py-2 text-sm font-semibold text-brand-700 focus:bg-brand-50">
            <Link href="/products">All products →</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Link href="/contact" className={navLink} data-active={active("/contact")}>Contact Us</Link>
    </>
  );
}
