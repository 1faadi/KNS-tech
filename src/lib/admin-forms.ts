// Pure parsing/validation for admin forms. No Next/Supabase imports (unit tested).

export type FieldErrors = Record<string, string>;
export type Parsed<T> = { data: T; errors?: undefined } | { data?: undefined; errors: FieldErrors };

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};
const opt = (s: string) => (s === "" ? null : s);

export const LEAD_STATUSES = ["new", "contacted", "quoted", "won", "lost", "spam"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/["']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

function slugOf(fd: FormData, name: string, errors: FieldErrors): string {
  const slug = str(fd, "slug") ? str(fd, "slug").toLowerCase() : slugify(name);
  if (!slug) errors.slug = "Slug is required.";
  else if (!SLUG_RE.test(slug) || slug.length > 80) errors.slug = "Use lowercase letters, numbers and single dashes.";
  return slug;
}

function len(errors: FieldErrors, key: string, v: string, max: number, label: string) {
  if (v.length > max) errors[key] = `${label} is too long (max ${max}).`;
}

function idOrNull(s: string): number | null {
  const n = Number(s);
  return s !== "" && Number.isInteger(n) && n > 0 ? n : null;
}

export function isHttpUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export type ProductInput = {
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

export function parseProduct(fd: FormData): Parsed<ProductInput> {
  const errors: FieldErrors = {};
  const name = str(fd, "name").replace(/\s+/g, " ");
  if (name.length < 2) errors.name = "Name is required.";
  len(errors, "name", name, 200, "Name");
  const slug = slugOf(fd, name, errors);
  const sku = str(fd, "sku");
  len(errors, "sku", sku, 80, "SKU");
  const category_id = idOrNull(str(fd, "category_id"));
  if (!category_id) errors.category_id = "Choose a category.";
  const short_description = str(fd, "short_description");
  len(errors, "short_description", short_description, 300, "Short description");
  const description = str(fd, "description");
  len(errors, "description", description, 20000, "Description");

  const keys = fd.getAll("specKey").map((v) => String(v).trim());
  const vals = fd.getAll("specValue").map((v) => String(v).trim());
  const specs: Record<string, string> = {};
  keys.forEach((k, i) => {
    if (!k) return;
    if (k.length > 60 || (vals[i] ?? "").length > 300) errors.specs = "Spec names max 60, values max 300 characters.";
    specs[k] = vals[i] ?? "";
  });
  if (Object.keys(specs).length > 50) errors.specs = "Max 50 specs.";

  const images = fd.getAll("images").map((v) => String(v).trim()).filter(Boolean);
  if (images.length > 12) errors.images = "Max 12 images.";
  if (images.some((u) => !isHttpUrl(u) || u.length > 1000)) errors.images = "Every image must be a valid http(s) URL.";

  if (Object.keys(errors).length) return { errors };
  return {
    data: {
      name,
      slug,
      sku: opt(sku),
      category_id: category_id!,
      brand_id: idOrNull(str(fd, "brand_id")),
      short_description: opt(short_description),
      description: opt(description),
      specs,
      images: [...new Set(images)],
      in_stock: fd.get("in_stock") === "on",
      featured: fd.get("featured") === "on",
      is_active: fd.get("is_active") === "on",
    },
  };
}

export type CategoryInput = {
  name: string;
  slug: string;
  description: string | null;
  intro: string | null;
  sort_order: number;
};

export function parseCategory(fd: FormData): Parsed<CategoryInput> {
  const errors: FieldErrors = {};
  const name = str(fd, "name");
  if (name.length < 2) errors.name = "Name is required.";
  len(errors, "name", name, 100, "Name");
  const slug = slugOf(fd, name, errors);
  const description = str(fd, "description");
  len(errors, "description", description, 300, "Description");
  const intro = str(fd, "intro");
  len(errors, "intro", intro, 5000, "Intro");
  const so = str(fd, "sort_order");
  const sort_order = so === "" ? 0 : Number(so);
  if (!Number.isInteger(sort_order) || Math.abs(sort_order) > 100000) errors.sort_order = "Sort order must be a whole number.";
  if (Object.keys(errors).length) return { errors };
  return { data: { name, slug, description: opt(description), intro: opt(intro), sort_order } };
}

export type BrandInput = { name: string; slug: string; logo_url: string | null };

/** Only files the brand form uploaded itself: our storage, brands/ folder. */
const LOGO_URL = /^https?:\/\/[^/]+\/storage\/v1\/object\/public\/product-images\/brands\/[\w-]+\.png$/;

export function parseBrand(fd: FormData): Parsed<BrandInput> {
  const errors: FieldErrors = {};
  const name = str(fd, "name");
  if (name.length < 1) errors.name = "Name is required.";
  len(errors, "name", name, 100, "Name");
  const slug = slugOf(fd, name, errors);
  const logo_url = opt(str(fd, "logo_url"));
  if (logo_url && !LOGO_URL.test(logo_url)) errors.logo_url = "Upload the logo file instead of linking to it.";
  if (Object.keys(errors).length) return { errors };
  return { data: { name, slug, logo_url } };
}

export function parseLeadUpdate(fd: FormData): Parsed<{ status: LeadStatus; notes: string | null }> {
  const status = str(fd, "status") as LeadStatus;
  const notes = str(fd, "notes");
  const errors: FieldErrors = {};
  if (!LEAD_STATUSES.includes(status)) errors.status = "Invalid status.";
  len(errors, "notes", notes, 4000, "Notes");
  if (Object.keys(errors).length) return { errors };
  return { data: { status, notes: opt(notes) } };
}

export function parsePassword(fd: FormData): Parsed<string> {
  const p = String(fd.get("password") ?? "");
  const c = String(fd.get("confirm") ?? "");
  if (p.length < 8) return { errors: { password: "Use at least 8 characters." } };
  if (p.length > 72) return { errors: { password: "Max 72 characters." } };
  if (p !== c) return { errors: { confirm: "Passwords do not match." } };
  return { data: p };
}

/** Keep only characters safe inside a PostgREST or() filter. */
export function safeFilterTerm(q: string | undefined): string {
  return (q ?? "").replace(/[^\p{L}\p{N} +@-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

/** RFC 4180 CSV with spreadsheet formula-injection guard. */
export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-]?\d[\d\s]*$/.test(s))) s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(","), ...rows.map((r) => columns.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}

/** Only allow redirects back into the admin area. */
export function safeNext(next: string | null | undefined, fallback = "/admin"): string {
  return next && /^\/admin(\/|$|\?)/.test(next) && !next.startsWith("//") ? next : fallback;
}
