"use client";

import { usePathname } from "next/navigation";
import { useActionState, useEffect } from "react";
import { submitLead, type LeadState } from "@/app/actions";

export type QuoteProduct = { id: number; name: string; sku: string | null };

const STORE_KEY = "quote-contact";

function remembered(): { name?: string; phone?: string } {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function QuoteForm({ product, inDialog }: { product?: QuoteProduct; inDialog?: boolean }) {
  const pathname = usePathname();
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, { ok: false });

  useEffect(() => {
    if (state.ok && state.waUrl) window.location.assign(state.waUrl);
  }, [state]);

  if (state.ok && state.waUrl) {
    return (
      <div role="status" className="space-y-3 text-center py-4">
        <p className="text-lg font-semibold">Request received ✓</p>
        <p className="text-slate-600">Opening WhatsApp so you can send your request…</p>
        <a href={state.waUrl} className="btn-wa w-full">
          Open WhatsApp
        </a>
      </div>
    );
  }

  // Values echo back after a validation error. Dialogs (client-only render) also
  // prefill the remembered contact; inline forms skip it to avoid hydration mismatch.
  const saved = inDialog ? remembered() : {};
  const v = state.values ?? {};
  const err = state.errors ?? {};

  return (
    <form
      action={(fd) => {
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify({ name: fd.get("name"), phone: fd.get("phone") }));
        } catch {}
        return action(fd);
      }}
      className="space-y-4"
    >
      {product && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">
          <div className="font-medium">{product.name}</div>
          {product.sku && <div className="text-slate-600">SKU: {product.sku}</div>}
          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="productName" value={product.name} />
        </div>
      )}
      <input type="hidden" name="sourceUrl" value={pathname} />
      {/* honeypot */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Field label="Your name" error={err.name}>
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          defaultValue={v.name ?? saved.name ?? ""}
          className="input"
          aria-invalid={!!err.name}
        />
      </Field>
      <Field label="Phone / WhatsApp number" error={err.phone}>
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          required
          pattern="[+0-9 ()\-]{10,20}"
          title="e.g. 0300 1234567 or +92 300 1234567"
          placeholder="0300 1234567"
          autoComplete="tel"
          defaultValue={v.phone ?? saved.phone ?? ""}
          className="input"
          aria-invalid={!!err.phone}
        />
      </Field>
      <Field label="Quantity" error={err.quantity}>
        <input
          name="quantity"
          type="number"
          inputMode="numeric"
          min={1}
          max={100000}
          step={1}
          defaultValue={v.quantity || "1"}
          className="input"
          aria-invalid={!!err.quantity}
        />
      </Field>
      <Field label={product ? "Details (optional)" : "What do you need?"} error={err.message}>
        <textarea
          name="message"
          rows={3}
          maxLength={1000}
          required={!product}
          placeholder={product ? "Specs, delivery city, deadline…" : "e.g. 10x Dell Latitude 5440, i5, 16GB"}
          defaultValue={v.message ?? ""}
          className="input"
          aria-invalid={!!err.message}
        />
      </Field>

      {state.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}{" "}
          {state.waUrl && (
            <a href={state.waUrl} className="underline font-medium">
              Open WhatsApp
            </a>
          )}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-wa w-full">
        {pending ? "Sending…" : "Get price on WhatsApp"}
      </button>
      <p className="text-xs text-slate-600 text-center">
        We reply within business hours. Your details are only used to send your quote.
      </p>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>
      {children}
      {error && <span className="block text-sm text-red-600 mt-1">{error}</span>}
    </label>
  );
}
