"use client";

import { saveBrand, saveCategory } from "@/app/admin/actions";
import { AdminForm, Field, Submit } from "./forms";

type Category = { id: number; name: string; slug: string; description: string | null; intro: string | null; sort_order: number };

export function CategoryForm({ category }: { category?: Category }) {
  return (
    <AdminForm action={saveCategory} className="grid gap-4 sm:grid-cols-2">
      {category && <input type="hidden" name="id" value={category.id} />}
      <Field name="name" label="Name">
        <input name="name" required maxLength={100} defaultValue={category?.name} className="input" />
      </Field>
      <Field name="slug" label="URL slug" hint="Leave blank to generate from the name.">
        <input name="slug" maxLength={80} defaultValue={category?.slug} className="input" />
      </Field>
      <div className="sm:col-span-2">
        <Field name="description" label="Short description" hint="Shown on the home page and as the Google description.">
          <input name="description" maxLength={300} defaultValue={category?.description ?? ""} className="input" />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field name="intro" label="Landing page text (SEO)" hint="Paragraph shown at the top of the category page.">
          <textarea name="intro" rows={4} maxLength={5000} defaultValue={category?.intro ?? ""} className="input" />
        </Field>
      </div>
      <Field name="sort_order" label="Sort order" hint="Lower numbers show first.">
        <input name="sort_order" type="number" step={1} defaultValue={category?.sort_order ?? 0} className="input" />
      </Field>
      <div className="sm:col-span-2">
        <Submit>{category ? "Save category" : "Create category"}</Submit>
      </div>
    </AdminForm>
  );
}

export function BrandForm({ brand }: { brand?: { id: number; name: string; slug: string } }) {
  return (
    <AdminForm action={saveBrand} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] items-end">
      {brand && <input type="hidden" name="id" value={brand.id} />}
      <Field name="name" label="Name">
        <input name="name" required maxLength={100} defaultValue={brand?.name} className="input" />
      </Field>
      <Field name="slug" label="URL slug" hint="Blank = from name">
        <input name="slug" maxLength={80} defaultValue={brand?.slug} className="input" />
      </Field>
      <Submit>{brand ? "Save brand" : "Create brand"}</Submit>
    </AdminForm>
  );
}
