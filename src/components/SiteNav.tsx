"use client";

import { ChevronDown, Menu, Search } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { site } from "@/config/site";
import { Logo } from "./Logo";
import { WhatsAppIcon } from "./site-ui";

type Cat = { slug: string; name: string };
const navLink = "rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-800 transition-colors";

/** Desktop: Categories dropdown + links. Mobile: menu button opening a Sheet. */
export function SiteNav({ categories, waHref }: { categories: Cat[]; waHref: string }) {
  return (
    <>
      <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger className={`${navLink} inline-flex items-center gap-1 outline-none data-[state=open]:bg-brand-50`}>
            Categories <ChevronDown aria-hidden className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 bg-white p-1">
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
        <Link href="/products" className={navLink}>Products</Link>
        <Link href="/contact" className={navLink}>Contact</Link>
        <a href={waHref} target="_blank" rel="noopener" className="btn-wa ml-1">
          <WhatsAppIcon className="size-4" /> WhatsApp
        </a>
      </nav>

      <div className="ml-auto flex items-center gap-1 lg:hidden">
        <Sheet>
          <SheetTrigger aria-label="Open menu" className="grid size-10 place-items-center rounded-lg text-slate-800 hover:bg-slate-100">
            <Menu className="size-6" />
          </SheetTrigger>
          <SheetContent side="right" className="w-[85vw] max-w-sm overflow-y-auto bg-white p-0">
            <SheetHeader className="border-b border-slate-200 p-4">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <SheetDescription className="sr-only">Site navigation</SheetDescription>
              <Logo tagline />
            </SheetHeader>
            <form action="/products" role="search" className="relative px-4">
              <Search aria-hidden className="pointer-events-none absolute left-7 top-1/2 size-4 -translate-y-1/2 text-slate-600" />
              <input type="search" name="q" placeholder="Search products…" aria-label="Search products" maxLength={100} className="input h-11 pl-9" />
            </form>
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
