import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { CopyrightYear } from "@/components/admin/AuthCard";
import { site } from "@/config/site";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

/** Auth screens: logo top-left, centred card over a faint grid, copyright bottom-left. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,#eef0f4_1px,transparent_1px),linear-gradient(to_bottom,#eef0f4_1px,transparent_1px)] [background-size:80px_80px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
      />
      <header className="relative px-6 py-6 sm:px-12">
        <Link href="/" aria-label={`${site.name} website`}><Logo /></Link>
      </header>
      <main className="relative grid flex-1 place-items-center px-4 py-8">{children}</main>
      <footer className="relative px-6 py-6 text-sm text-slate-600 sm:px-12">
        © <CopyrightYear /> {site.name}
      </footer>
      <Toaster position="top-center" richColors />
    </div>
  );
}
