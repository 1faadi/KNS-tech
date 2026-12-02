"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QuoteForm, type QuoteProduct } from "./QuoteForm";

/** Button that opens the price-request form in a shadcn Dialog (content mounts only when open). */
export function QuoteButton({
  product,
  label = "Get Latest Price",
  className = "btn-primary",
}: {
  product?: QuoteProduct;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={className}>
          {label}
        </button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain bg-white p-5 sm:max-w-md sm:p-6"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).querySelector<HTMLInputElement>("input[name=name]")?.focus();
        }}
      >
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-lg font-semibold text-slate-900">Get latest price &amp; discount</DialogTitle>
          <DialogDescription className="text-slate-600">
            Fill in your details, we&apos;ll continue on WhatsApp.
          </DialogDescription>
        </DialogHeader>
        <QuoteForm product={product} inDialog />
      </DialogContent>
    </Dialog>
  );
}
