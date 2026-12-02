import { site } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * KNS Technologies wordmark (real text: crisp at any size, readable by Google).
 *   KNS (large) + Technologies (smaller)
 *   KETHWAAL & SONS (micro)
 *   Smart IT & Seamless Procurement (optional tagline)
 */
export function Logo({ tagline = false, invert = false, className = "" }: { tagline?: boolean; invert?: boolean; className?: string }) {
  const main = invert ? "text-white" : "text-brand-700";
  const sub = invert ? "text-white/90" : "text-slate-800";
  const tiny = invert ? "text-white/70" : "text-slate-600";
  return (
    <span className={cn("inline-flex flex-col leading-none select-none", className)} role="img" aria-label={`${site.name}, ${site.company}`}>
      <span className="flex items-baseline gap-1" aria-hidden>
        <span className={`text-[1.75rem] font-black tracking-tight ${main}`}>
          K<span className="tracking-[-0.06em]">NS</span>
        </span>
        <span className={`text-[1.05rem] font-semibold tracking-tight ${sub}`}>Technologies</span>
      </span>
      <span className={`mt-[3px] text-[0.5rem] font-medium uppercase tracking-[0.32em] ${tiny}`} aria-hidden>
        {site.company}
      </span>
      {tagline && (
        <span className={`mt-1 text-[0.65rem] font-medium ${invert ? "text-white/80" : "text-brand-600"}`} aria-hidden>
          {site.slogan}
        </span>
      )}
    </span>
  );
}
