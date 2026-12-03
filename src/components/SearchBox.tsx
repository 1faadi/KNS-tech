"use client";

import { Loader2, PackageSearch, Search } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Hit = { slug: string; name: string; image: string | null; category: string; brand: string | null };

/**
 * Header search with live suggestions (debounced). Enter / "See all" goes to the full
 * results page; arrow keys move through suggestions. Works as a plain GET form without JS.
 */
export function SearchBox({ className, placeholder = "Search laptops, switches, printers…", autoFocus, withButton }: { className?: string; placeholder?: string; autoFocus?: boolean; withButton?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return; // list is hidden below 2 chars
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const j = (await r.json()) as { items: Hit[]; total: number };
        setHits(j.items);
        setTotal(j.total);
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted or offline: keep previous */
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (slug?: string) => {
    setOpen(false);
    if (slug) router.push(`/products/${slug}`);
    else if (q.trim()) router.push(`/products?q=${encodeURIComponent(q.trim())}`);
  };
  const showList = open && q.trim().length >= 2;

  return (
    <form
      ref={box}
      action="/products"
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        go(active >= 0 ? hits[active]?.slug : undefined);
      }}
    >
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      <input
        type="search"
        name="q"
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => hits.length && setOpen(true)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          else if (e.key === "Escape") setOpen(false);
        }}
        placeholder={placeholder}
        aria-label="Search products"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        maxLength={100}
        autoComplete="off"
        className={cn("input h-10 pl-9", withButton ? "pr-28" : "pr-9")}
      />
      {loading && <Loader2 aria-hidden className={cn("absolute top-1/2 size-4 -translate-y-1/2 animate-spin text-slate-500", withButton ? "right-28" : "right-3")} />}
      {withButton && (
        <button type="submit" className="btn-gold absolute inset-y-1 right-1 px-4">
          <Search aria-hidden className="size-4" /> Search
        </button>
      )}

      {showList && (
        <div id={listId} role="listbox" aria-label="Search suggestions" className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {hits.length === 0 && !loading ? (
            <div className="flex items-center gap-3 px-4 py-5 text-sm text-slate-600">
              <PackageSearch className="size-5 shrink-0 text-slate-400" aria-hidden />
              No products match “{q.trim()}”. We can still source it. Ask on WhatsApp.
            </div>
          ) : (
            <ul className="max-h-[min(70dvh,26rem)] overflow-y-auto py-1">
              {hits.map((h, i) => (
                <li key={h.slug} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(h.slug)}
                    className={cn("flex w-full items-center gap-3 px-3 py-2 text-left", i === active ? "bg-brand-50" : "hover:bg-slate-50")}
                  >
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-md border border-slate-100 bg-white">
                      {h.image ? <Image src={h.image} alt="" fill sizes="44px" className="object-contain p-0.5" /> : <PackageSearch className="m-auto mt-3 size-5 text-slate-300" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">{h.name}</span>
                      <span className="block truncate text-xs text-slate-600">{[h.brand, h.category].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {total > 0 && (
            <button type="submit" className="block w-full border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-left text-sm font-semibold text-brand-700 hover:bg-brand-50">
              See all {total} result{total === 1 ? "" : "s"} for “{q.trim()}” →
            </button>
          )}
        </div>
      )}
    </form>
  );
}
