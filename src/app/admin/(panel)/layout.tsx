import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { site } from "@/config/site";
import { AdminMobileNav, AdminNav, UserMenu } from "@/components/admin/AdminChrome";
import { ADMIN_NAV } from "@/components/admin/nav";
import { Logo } from "@/components/Logo";
import { AdminPageSkeleton } from "@/components/admin/ui";
import { Toaster } from "@/components/ui/sonner";
import { FlashToast } from "@/components/admin/FlashToast";
import { requireAdmin } from "@/lib/admin";

// Admin is per-request (session + live data): allowed to block on navigation.
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: `%s · Admin · ${site.name}` },
  robots: { index: false, follow: false },
};

/** Static links shown while the URL-aware nav streams in. */
const NavFallback = () => (
  <nav aria-label="Admin" className="flex flex-col gap-1">
    {ADMIN_NAV.map(([href, label]) => (
      <Link key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700">{label}</Link>
    ))}
  </nav>
);

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh bg-slate-100 md:flex">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-4 overflow-y-auto border-r border-slate-200 bg-white p-4 md:flex">
        <Link href="/admin" className="px-2 py-1" aria-label="Admin dashboard">
          <Logo compact />
        </Link>
        <Suspense fallback={<NavFallback />}>
          <AdminNav />
        </Suspense>
        <div className="mt-auto">
          <Suspense fallback={null}>
            <UserBox />
          </Suspense>
        </div>
      </aside>

      {/* phone/tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-3 backdrop-blur md:hidden">
        <Link href="/admin" aria-label="Admin dashboard"><Logo /></Link>
        <Suspense fallback={null}>
          <MobileNav />
        </Suspense>
      </header>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Suspense fallback={<AdminPageSkeleton />}>{children}</Suspense>
      </main>
      {/* bottom: at the top it covered the page's "New …" button, and hovering a toast keeps it open */}
      <Toaster position="bottom-right" richColors closeButton duration={6000} />
      <Suspense fallback={null}><FlashToast /></Suspense>
    </div>
  );
}

async function UserBox() {
  const { user } = await requireAdmin();
  return <UserMenu email={user.email ?? ""} />;
}

async function MobileNav() {
  const { user } = await requireAdmin();
  return <AdminMobileNav email={user.email ?? ""} />;
}
