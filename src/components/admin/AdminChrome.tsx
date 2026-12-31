"use client";

import { ChevronsUpDown, LogOut, Menu, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/admin/actions";
import { Logo } from "@/components/Logo";
import { ADMIN_NAV } from "./nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
}

const item = (active: boolean) =>
  `block whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    active ? "bg-brand-700 text-white" : "text-slate-700 hover:bg-brand-50 hover:text-brand-900"
  }`;

export function AdminNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1">
      {ADMIN_NAV.map(([href, label]) => (
        <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} className={item(isActive(href))}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Phone/tablet: top bar menu button opening the nav in a Sheet. */
export function AdminMobileNav({ email }: { email: string }) {
  const isActive = useActive();
  return (
    <Sheet>
      <SheetTrigger aria-label="Open admin menu" className="grid size-10 place-items-center rounded-lg text-slate-800 hover:bg-slate-100">
        <Menu className="size-6" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto bg-white p-0">
        <SheetHeader className="border-b border-slate-200 p-4">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <SheetDescription className="sr-only">Admin navigation</SheetDescription>
          <Logo compact />
        </SheetHeader>
        <nav aria-label="Admin mobile" className="flex flex-col gap-1 px-3">
          {ADMIN_NAV.map(([href, label]) => (
            <SheetClose asChild key={href}>
              <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={`${item(isActive(href))} py-2.5 text-base`}>
                {label}
              </Link>
            </SheetClose>
          ))}
        </nav>
        <div className="mt-auto border-t border-slate-200 p-4 text-sm">
          <p className="truncate text-slate-600" title={email}>{email}</p>
          <form action={signOut}>
            <button className="mt-2 inline-flex items-center gap-2 font-medium text-brand-700 hover:underline">
              <LogOut className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Account dropdown (shadcn DropdownMenu). */
export function UserMenu({ email }: { email: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 text-left text-sm hover:bg-slate-50 outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800">
          <UserRound className="size-4" />
        </span>
        <span className="min-w-0 flex-1 truncate text-slate-700" title={email}>{email}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-slate-600" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-56 bg-white">
        <DropdownMenuLabel className="truncate text-xs font-normal text-slate-600">{email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link href="/admin/account">Account &amp; password</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link href="/" target="_blank">View website ↗</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem asChild className="cursor-pointer text-red-700 focus:text-red-800">
            <button type="submit" className="w-full">
              <LogOut className="size-4" /> Sign out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
