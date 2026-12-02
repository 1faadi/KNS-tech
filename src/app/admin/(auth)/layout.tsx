import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <div className="min-h-dvh grid place-items-center bg-slate-100 p-4">{children}</div>;
}
