import type { Metadata } from "next";
import { site } from "@/config/site";
import { QuoteForm } from "@/components/QuoteForm";
import { Breadcrumbs, waLink, WhatsAppIcon } from "@/components/site-ui";

export const metadata: Metadata = {
  title: "Contact & Request a Quote",
  description: `Request a quote for laptops, networking, printers and IT equipment. Contact ${site.name} on WhatsApp, phone or email.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="container-x py-8">
      <Breadcrumbs items={[{ name: "Contact", href: "/contact" }]} />
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <h1 className="text-3xl font-bold">Request a quote</h1>
          <p className="mt-3 text-slate-600">
            Need several items, a full office setup, or something not listed? Tell us what you need and we&apos;ll
            reply on WhatsApp with prices and availability.
          </p>
          <ul className="mt-6 space-y-3 text-slate-700">
            <li>
              <a href={waLink()} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-semibold text-[#15803d] hover:underline">
                <WhatsAppIcon /> WhatsApp: {site.phone}
              </a>
            </li>
            <li>Phone: <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:underline">{site.phone}</a></li>
            <li>Email: <a href={`mailto:${site.email}`} className="hover:underline">{site.email}</a></li>
            <li>Address: {site.address}</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <QuoteForm />
        </div>
      </div>
    </div>
  );
}
