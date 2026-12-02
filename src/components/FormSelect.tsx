"use client";

import { useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type Option = { value: string; label: string };

// Radix forbids "" as an item value; "All …" options use this and post as "".
const EMPTY = "__empty__";

/**
 * shadcn Select that behaves like a native <select> inside a <form>:
 * posts its value through a hidden input (works with GET filter forms and server actions),
 * supports an "empty" option, and can submit its form on change.
 */
export function FormSelect({
  name,
  options,
  defaultValue = "",
  placeholder,
  ariaLabel,
  autoSubmit = false,
  className,
  size = "default",
}: {
  name: string;
  options: Option[];
  defaultValue?: string;
  placeholder?: string;
  ariaLabel: string;
  autoSubmit?: boolean;
  className?: string;
  size?: "sm" | "default";
}) {
  const [value, setValue] = useState(defaultValue === "" ? EMPTY : defaultValue);
  const hidden = useRef<HTMLInputElement>(null);
  const hasEmpty = options.some((o) => o.value === "");

  return (
    <>
      <input ref={hidden} type="hidden" name={name} value={value === EMPTY ? "" : value} />
      <Select
        value={value === EMPTY && !hasEmpty ? undefined : value}
        onValueChange={(v) => {
          setValue(v);
          if (hidden.current) hidden.current.value = v === EMPTY ? "" : v; // before submit
          if (autoSubmit) hidden.current?.form?.requestSubmit();
        }}
      >
        <SelectTrigger
          aria-label={ariaLabel}
          size={size}
          className={cn("w-full bg-white data-[size=default]:h-10 text-base sm:text-sm", className)}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-72">
          {options.map((o) => (
            <SelectItem key={o.value || EMPTY} value={o.value || EMPTY}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
