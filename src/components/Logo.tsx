import Image from "next/image";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import mark from "../../public/logo-mark.png";

/**
 * Gold K&S monogram + wordmark (real text: crisp at any size, readable by Google).
 *   KNS TECHNOLOGIES
 *   Kethwaal & Sons · Smart IT & Seamless Procurement (tagline)
 * `invert` = on the navy header/footer. `compact` = narrow spots (admin sidebar): KNS over Technologies.
 */
export function Logo({ tagline = false, invert = false, compact = false, className = "" }: { tagline?: boolean; invert?: boolean; compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)} role="img" aria-label={`${site.name}, ${site.company}`}>
      <Image src={mark} alt="" width={64} height={36} priority className={cn("w-auto shrink-0", compact ? "h-8" : "h-9")} />
      <span aria-hidden className={cn("flex flex-col leading-none border-l pl-2.5", invert ? "border-white/25" : "border-slate-300")}>
        <span className={cn("whitespace-nowrap font-bold uppercase", compact ? "text-[0.65rem] tracking-[0.08em]" : "text-[0.95rem] tracking-[0.08em]", invert ? "text-white" : "text-brand-900")}>
          <span className={compact ? "block text-lg leading-none" : undefined}>KNS</span> Technologies
        </span>
        <span className={cn("mt-1 whitespace-nowrap font-medium uppercase", compact ? "text-[0.5rem] tracking-[0.12em]" : "text-[0.6rem] tracking-[0.22em]", invert ? "text-gold-300" : "text-amber-800")}>
          {site.company}
        </span>
        {tagline && (
          <span className={cn("mt-1 text-[0.62rem]", invert ? "text-white/75" : "text-slate-600")}>{site.slogan}</span>
        )}
      </span>
    </span>
  );
}
