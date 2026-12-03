"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { setLeadStatus, toggleProduct } from "@/app/admin/actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/admin-forms";
import { cn } from "@/lib/utils";
import { STATUS_STYLE } from "./status";

const label = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Status dropdown in the leads table: optimistic, confirmed by the server, rolled back on failure. */
export function LeadStatusSelect({ id, status, name }: { id: string; status: LeadStatus; name: string }) {
  // Optimistic while saving; afterwards it always shows the server's value (the action
  // revalidates the admin pages, so the new status arrives with the response).
  const [value, setOptimistic] = useOptimistic(status);
  const [pending, start] = useTransition();
  return (
    <Select
      value={value}
      disabled={pending}
      onValueChange={(v) =>
        start(async () => {
          setOptimistic(v as LeadStatus);
          const r = await setLeadStatus(id, v as LeadStatus);
          if (r.ok) toast.success(r.message ?? "Saved.");
          else toast.error(r.message ?? "Could not change status.");
        })
      }
    >
      <SelectTrigger aria-label={`Status for ${name}`} size="sm" className={cn("h-8 w-32 border-transparent font-medium", STATUS_STYLE[value])}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" className="bg-white">
        {LEAD_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>{label(s)}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Pill toggle in the products table (visible / stock / featured). */
export function ProductToggle({
  id,
  field,
  on,
  labels,
  name,
}: {
  id: number;
  field: "is_active" | "featured" | "in_stock";
  on: boolean;
  labels: [string, string];
  name: string;
}) {
  const [value, setOptimistic] = useOptimistic(on);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`${name}: ${value ? labels[0] : labels[1]} (click to change)`}
      onClick={() =>
        start(async () => {
          setOptimistic(!value);
          const r = await toggleProduct(id, field, !value);
          if (!r.ok) toast.error(r.message ?? "Could not update.");
        })
      }
      className={cn(
        "whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-70",
        value ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-slate-100 text-slate-700 hover:bg-slate-200",
      )}
    >
      {value ? labels[0] : labels[1]}
    </button>
  );
}
