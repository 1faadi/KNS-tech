"use client";

import { Search } from "lucide-react";
import Form from "next/form";
import type { Brand, Category } from "@/lib/types";
import { FormSelect } from "./FormSelect";

/** GET filter form; selects submit on change. */
export function FilterBar({
  action,
  q,
  category,
  brand,
  categories,
  brands,
}: {
  action: string;
  q?: string;
  category?: string;
  brand?: string;
  categories?: Category[];
  brands?: Brand[];
}) {
  return (
    <Form action={action} className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="search">
      <div className="relative col-span-2 sm:flex-1 sm:min-w-56">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-600" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search products, models, SKU…"
          aria-label="Search products"
          maxLength={100}
          className="input h-10 pl-9"
        />
      </div>
      {categories && (
        <div className={brands ? "sm:w-52" : "col-span-1 sm:w-52"}>
          <FormSelect
            name="category"
            ariaLabel="Category"
            defaultValue={category ?? ""}
            autoSubmit
            options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
          />
        </div>
      )}
      {brands && (
        <div className={categories ? "sm:w-44" : "col-span-1 sm:w-44"}>
          <FormSelect
            name="brand"
            ariaLabel="Brand"
            defaultValue={brand ?? ""}
            autoSubmit
            options={[{ value: "", label: "All brands" }, ...brands.map((b) => ({ value: b.slug, label: b.name }))]}
          />
        </div>
      )}
      <button type="submit" className={`btn-primary h-10 ${categories && brands ? "col-span-2" : ""}`}>
        Search
      </button>
    </Form>
  );
}
