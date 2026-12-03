"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff, Link2, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import { importImageUrl, saveProduct } from "@/app/admin/actions";
import { isHttpUrl, slugify } from "@/lib/admin-forms";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { FormSelect } from "@/components/FormSelect";
import { AdminForm, Field, FieldError, Submit } from "./forms";

export type AdminProduct = {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  category_id: number;
  brand_id: number | null;
  short_description: string | null;
  description: string | null;
  specs: Record<string, string>;
  images: string[];
  in_stock: boolean;
  featured: boolean;
  is_active: boolean;
};
type Opt = { id: number; name: string };

export function ProductForm({ product, categories, brands }: { product?: AdminProduct; categories: Opt[]; brands: Opt[] }) {
  const [name, setName] = useState(product?.name ?? "");
  return (
    <AdminForm action={saveProduct} className="grid items-start gap-6 lg:grid-cols-3">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="lg:col-span-2 space-y-4 rounded-xl bg-white border border-slate-200 p-5">
        <Field name="name" label="Product name">
          <input name="name" maxLength={200} defaultValue={product?.name} onChange={(e) => setName(e.target.value)} className="input" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="slug" label="URL slug" hint={`Leave blank for: ${slugify(name) || "auto"}`}>
            <input name="slug" maxLength={80} defaultValue={product?.slug} placeholder={slugify(name)} className="input" />
          </Field>
          <Field name="sku" label="SKU / model">
            <input name="sku" maxLength={80} defaultValue={product?.sku ?? ""} className="input" />
          </Field>
        </div>
        <Field name="short_description" label="Short description" hint="Shown on cards and in Google results. Max 300 characters.">
          <textarea name="short_description" rows={2} maxLength={300} defaultValue={product?.short_description ?? ""} className="input" />
        </Field>
        <Field name="description" label="Full description">
          <textarea name="description" rows={8} maxLength={20000} defaultValue={product?.description ?? ""} className="input" />
        </Field>
        <SpecsEditor initial={product?.specs ?? {}} />
        <ImageManager initial={product?.images ?? []} />
      </div>

      <div className="space-y-4">
        <div className="space-y-4 rounded-xl bg-white border border-slate-200 p-5">
          <Field name="category_id" label="Category">
            <FormSelect
              name="category_id"
              ariaLabel="Category"
              placeholder="Choose…"
              defaultValue={product ? String(product.category_id) : ""}
              options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
            />
          </Field>
          <Field name="brand_id" label="Brand">
            <FormSelect
              name="brand_id"
              ariaLabel="Brand"
              defaultValue={product?.brand_id ? String(product.brand_id) : ""}
              options={[{ value: "", label: "No brand" }, ...brands.map((b) => ({ value: String(b.id), label: b.name }))]}
            />
          </Field>
          <Check name="is_active" label="Visible on website" defaultChecked={product?.is_active ?? true} />
          <Check name="in_stock" label="In stock" defaultChecked={product?.in_stock ?? true} />
          <Check name="featured" label="Featured on home page" defaultChecked={product?.featured ?? false} />
        </div>
        <Submit className="btn-primary h-11 w-full">{product ? "Save changes" : "Create product"}</Submit>
      </div>
    </AdminForm>
  );
}

function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-brand-700" />
      {label}
    </label>
  );
}

let specSeq = 0;

function SpecsEditor({ initial }: { initial: Record<string, string> }) {
  const row = (k = "", v = "") => ({ id: ++specSeq, k, v });
  const [rows, setRows] = useState(() => {
    const r = Object.entries(initial).map(([k, v]) => row(k, v));
    return r.length ? r : [row()];
  });
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-slate-700 mb-1">Specifications</legend>
      {rows.map((r, i) => (
        <div key={r.id} className="flex gap-2">
          <input name="specKey" defaultValue={r.k} placeholder="e.g. Processor" aria-label={`Spec ${i + 1} name`} maxLength={60} className="input w-2/5 min-w-0" />
          <input name="specValue" defaultValue={r.v} placeholder="e.g. Intel Core i5-1335U" aria-label={`Spec ${i + 1} value`} maxLength={300} className="input min-w-0 flex-1" />
          <button type="button" aria-label={`Remove spec ${i + 1}`} onClick={() => setRows(rows.filter((x) => x.id !== r.id))} className="grid size-10 shrink-0 place-items-center rounded-lg border border-slate-300 text-slate-600 hover:bg-red-50 hover:text-red-700"><X className="size-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setRows([...rows, row()])} className="btn-outline h-9 text-sm"><Plus className="size-4" aria-hidden /> Add spec</button>
      <FieldError name="specs" />
    </fieldset>
  );
}

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

function ImageManager({ initial }: { initial: string[] }) {
  const [urls, setUrls] = useState(initial);
  const [busy, setBusy] = useState<"" | "upload" | "url">("");
  const [err, setErr] = useState("");
  const [paste, setPaste] = useState("");
  const [broken, setBroken] = useState<Set<string>>(new Set());

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setErr("");
    setBusy("upload");
    const sb = supabaseBrowser();
    const added: string[] = [];
    for (const f of Array.from(files)) {
      if (!TYPES.includes(f.type)) { setErr(`${f.name}: use JPG, PNG, WebP or AVIF.`); continue; }
      if (f.size > MAX_BYTES) { setErr(`${f.name}: max 5 MB.`); continue; }
      const ext = f.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `products/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from("product-images").upload(path, f, { contentType: f.type, cacheControl: "31536000" });
      if (error) { setErr(`${f.name}: ${error.message}`); continue; }
      added.push(sb.storage.from("product-images").getPublicUrl(path).data.publicUrl);
    }
    setUrls((u) => [...u, ...added].slice(0, 12));
    setBusy("");
  }

  async function addUrl() {
    const u = paste.trim();
    if (!u) return;
    if (!isHttpUrl(u)) return setErr("Enter a valid http(s) image link.");
    setErr("");
    setBusy("url");
    const r = await importImageUrl(u);
    setBusy("");
    if (r.error || !r.url) return setErr(r.error ?? "Couldn't import that image.");
    setUrls((list) => (list.includes(r.url!) ? list : [...list, r.url!].slice(0, 12)));
    setPaste("");
  }

  const move = (i: number, d: -1 | 1) => {
    const n = [...urls];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    setUrls(n);
  };

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 text-sm font-medium text-slate-700">
        Images <span className="font-normal text-slate-600">(first = main image, max 12)</span>
      </legend>
      {urls.map((u) => <input key={u} type="hidden" name="images" value={u} />)}
      {urls.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {urls.map((u, i) => (
            <li key={u} className={`overflow-hidden rounded-lg border bg-white ${broken.has(u) ? "border-red-300" : "border-slate-200"}`}>
              <div className="relative aspect-square bg-slate-50">
                {broken.has(u) ? (
                  <div className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-red-700">
                    <span><ImageOff className="mx-auto mb-1 size-5" aria-hidden />Image can&apos;t load. Remove it.</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- admin preview
                  <img src={u} alt={`Image ${i + 1}`} onError={() => setBroken((b) => new Set(b).add(u))} className="size-full object-contain" />
                )}
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-brand-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">Main</span>}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 px-1 py-1">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move image ${i + 1} left`} className="grid size-7 place-items-center rounded hover:bg-slate-100 disabled:opacity-30"><ChevronLeft className="size-4" /></button>
                <button type="button" onClick={() => setUrls(urls.filter((x) => x !== u))} aria-label={`Remove image ${i + 1}`} className="grid size-7 place-items-center rounded text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
                <button type="button" disabled={i === urls.length - 1} onClick={() => move(i, 1)} aria-label={`Move image ${i + 1} right`} className="grid size-7 place-items-center rounded hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className={`btn-outline h-10 shrink-0 cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy === "upload" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
          {busy === "upload" ? "Uploading…" : "Upload images"}
          <input type="file" accept={TYPES.join(",")} multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} aria-label="Upload images" />
        </label>
        <span className="text-center text-xs text-slate-600 sm:text-left">or</span>
        <div className="flex flex-1 gap-2">
          <input
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addUrl(); } }}
            placeholder="Paste an image link (https://…)"
            aria-label="Image URL"
            className="input h-10 min-w-0 flex-1"
          />
          <button type="button" disabled={busy !== "" || !paste.trim()} onClick={addUrl} className="btn-outline h-10 shrink-0">
            {busy === "url" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
            {busy === "url" ? "Importing…" : "Add URL"}
          </button>
        </div>
      </div>
      <p className="text-xs text-slate-600">Linked images are copied to your Cloudinary so they always load. Use the picture&apos;s own address (right-click → Copy image address).</p>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <FieldError name="images" />
    </fieldset>
  );
}
