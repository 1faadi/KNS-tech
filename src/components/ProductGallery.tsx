"use client";

import { PackageSearch } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Main image + clickable thumbnails. */
export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const main = images[i];
  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {main ? (
          <Image key={main} src={main} alt={name} fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-contain p-6 animate-in fade-in duration-200" />
        ) : (
          <div aria-hidden className="absolute inset-0 grid place-items-center text-slate-300">
            <PackageSearch className="size-1/3" strokeWidth={1.25} />
          </div>
        )}
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {images.slice(0, 10).map((src, n) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setI(n)}
                aria-label={`Show image ${n + 1} of ${images.length}`}
                aria-current={n === i}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-lg border bg-white transition",
                  n === i ? "border-brand-600 ring-2 ring-brand-600/25" : "border-slate-200 hover:border-slate-400",
                )}
              >
                <Image src={src} alt="" fill sizes="(min-width:768px) 10vw, 25vw" className="object-contain p-1.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
