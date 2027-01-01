"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { addAdmin, saveBrand, saveCategory } from "@/app/admin/actions";
import { BRAND_LOGOS } from "@/config/brand-logos";
import { AdminForm, Field, FormModal, PasswordInput, Submit } from "./forms";
import { LogoField } from "./LogoField";

type Category = { id: number; name: string; slug: string; description: string | null; intro: string | null; sort_order: number };
type Brand = { id: number; name: string; slug: string; logo_url: string | null };

const editIcon = "grid size-8 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-brand-700";

function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  return (
    <AdminForm action={saveCategory} onSuccess={onDone} className="grid gap-4 sm:grid-cols-2">
      {category && <input type="hidden" name="id" value={category.id} />}
      <Field name="name" label="Name">
        <input name="name" maxLength={100} defaultValue={category?.name} autoFocus className="input" />
      </Field>
      <Field name="slug" label="URL slug" hint="Blank = from the name">
        <input name="slug" maxLength={80} defaultValue={category?.slug} className="input" />
      </Field>
      <div className="sm:col-span-2">
        <Field name="description" label="Short description" hint="Shown on the home page and as the Google description.">
          <input name="description" maxLength={300} defaultValue={category?.description ?? ""} className="input" />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field name="intro" label="Landing page text (SEO)" hint="Paragraph at the top of the category page.">
          <textarea name="intro" rows={4} maxLength={5000} defaultValue={category?.intro ?? ""} className="input" />
        </Field>
      </div>
      <Field name="sort_order" label="Sort order" hint="Lower numbers show first.">
        <input name="sort_order" type="number" step={1} defaultValue={category?.sort_order ?? 0} className="input" />
      </Field>
      <div className="flex items-end justify-end gap-2 sm:col-span-2">
        <button type="button" onClick={onDone} className="btn-outline h-10">Cancel</button>
        <Submit className="btn-primary h-10">{category ? "Save category" : "Create category"}</Submit>
      </div>
    </AdminForm>
  );
}

export function CategoryModal({ category }: { category?: Category }) {
  return (
    <FormModal
      wide
      title={category ? `Edit ${category.name}` : "New category"}
      trigger={
        category ? (
          <button type="button" aria-label={`Edit ${category.name}`} title="Edit" className={editIcon}><Pencil className="size-4" /></button>
        ) : (
          <button type="button" className="btn-primary"><Plus className="size-4" aria-hidden /> New category</button>
        )
      }
    >
      {(close) => <CategoryForm category={category} onDone={close} />}
    </FormModal>
  );
}

function BrandForm({ brand, onDone }: { brand?: Brand; onDone: () => void }) {
  const [uploading, setUploading] = useState(false);
  return (
    <AdminForm action={saveBrand} onSuccess={onDone} className="space-y-4">
      {brand && <input type="hidden" name="id" value={brand.id} />}
      <Field name="name" label="Name">
        <input name="name" maxLength={100} defaultValue={brand?.name} autoFocus className="input" />
      </Field>
      <Field name="slug" label="URL slug" hint="Blank = from the name">
        <input name="slug" maxLength={80} defaultValue={brand?.slug} className="input" />
      </Field>
      <LogoField initial={brand?.logo_url ?? null} builtIn={brand && BRAND_LOGOS[brand.slug]?.src} onBusy={setUploading} />
      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onDone} className="btn-outline h-10">Cancel</button>
        <Submit className="btn-primary h-10" disabled={uploading}>{brand ? "Save brand" : "Create brand"}</Submit>
      </div>
    </AdminForm>
  );
}

export function BrandModal({ brand }: { brand?: Brand }) {
  return (
    <FormModal
      title={brand ? `Edit ${brand.name}` : "New brand"}
      trigger={
        brand ? (
          <button type="button" aria-label={`Edit ${brand.name}`} title="Edit" className={editIcon}><Pencil className="size-4" /></button>
        ) : (
          <button type="button" className="btn-primary"><Plus className="size-4" aria-hidden /> New brand</button>
        )
      }
    >
      {(close) => <BrandForm brand={brand} onDone={close} />}
    </FormModal>
  );
}

export function AddAdminModal() {
  return (
    <FormModal
      title="Add admin"
      description="Creates a login with this temporary password. Share it privately; they can change it under Account."
      trigger={<button type="button" className="btn-primary"><Plus className="size-4" aria-hidden /> Add admin</button>}
    >
      {(close) => (
        <AdminForm action={addAdmin} onSuccess={close} className="space-y-4">
          <Field name="email" label="Email">
            <input name="email" type="email" autoComplete="off" autoFocus className="input" />
          </Field>
          <Field name="password" label="Temporary password" hint="At least 8 characters.">
            <PasswordInput label="Temporary password" name="password" minLength={8} autoComplete="new-password" />
          </Field>
          <Field name="confirm" label="Confirm password">
            <PasswordInput label="Confirm password" name="confirm" minLength={8} autoComplete="new-password" />
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={close} className="btn-outline h-10">Cancel</button>
            <Submit className="btn-primary h-10">Add admin</Submit>
          </div>
        </AdminForm>
      )}
    </FormModal>
  );
}
