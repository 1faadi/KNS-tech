// Phase 2: upload product images to Cloudinary and upsert everything into Supabase.
//
//   node scripts/catalog/seed.mjs            # upload missing images + upsert rows
//   node scripts/catalog/seed.mjs --no-images
//
// Needs in .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
// CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, (REVALIDATE_SECRET, NEXT_PUBLIC_SITE_URL optional).
// Re-runnable: uploaded URLs are cached back into data/catalog.json; rows upsert by slug.
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { CATEGORIES } from "./config.mjs";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);
const env = process.env;
const FILE = new URL("../../data/catalog.json", import.meta.url);
const data = JSON.parse(readFileSync(FILE, "utf8"));
const save = () => writeFileSync(FILE, JSON.stringify(data, null, 2));

const BRAND_NAMES = { DELL: "Dell", "KINGSTON TECHNOLOGY": "Kingston", "R-GO TOOLS": "R-Go", LENOVO: "Lenovo", SAMSUNG: "Samsung", KINGSTON: "Kingston", EPSON: "Epson", EATON: "Eaton", ACER: "Acer", ASUS: "ASUS" };
const brandName = (b) => BRAND_NAMES[b.toUpperCase()] ?? b;
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Display name: brand casing, no trailing Icecat category words, desktop form factor. */
function displayName(p) {
  const variant = p.base && p.name.startsWith(p.base) ? p.name.slice(p.base.length) : "";
  const raw = p.base ?? p.name;
  const tailRe = /(?:\s+[a-z][a-z\-/&]*)+(?:\s*\([A-Z]+\))?$/; // "... computer monitor"
  const tail = raw.match(tailRe)?.[0].trim() ?? "";
  let base = raw.replace(tailRe, "");
  const t = p.icecat_title ?? "";
  if (p.category === "toners-ink" && /toner/i.test(p.name) && !/toner/i.test(base)) base += " Toner";
  if (p.category === "accessories" && tail) base += " " + tail.replace(/\b\w/g, (c) => c.toUpperCase());
  if (p.category === "storage") {
    const cap = t.match(/\b(\d+(?:\.\d+)?) ?(GB|TB)\b/);
    const kind = /SSD|Solid State/i.test(t) ? "SSD" : /hard drive|HDD/i.test(t) ? "HDD" : /USB flash/i.test(t) ? "USB Flash Drive" : "";
    base += [cap && ` ${cap[1]}${cap[2]}`, kind && ` ${kind}`].filter(Boolean).join("");
  }
  if (p.category === "ups-power") {
    const va = t.match(/(\d[\d.,]*) ?VA\b/)?.[1];
    if (va && !base.includes("VA")) base += ` ${va}VA UPS`;
  }
  if (p.category === "desktops") {
    const ff = /All-in-One/i.test(t) ? "All-in-One" : /MFF|Micro|Mini PC/i.test(t) ? "Micro" : /\bSFF\b/.test(t) ? "SFF" : /Tower/i.test(t) ? "Tower" : "";
    if (ff && !base.includes(ff)) base += ` ${ff}`;
  }
  return (base + variant).replace(new RegExp(`^${p.brand}(?=\\s)`, "i"), brandName(p.brand));
}

// ---------- Cloudinary (signed upload from remote URL) ----------
async function upload(url, publicId) {
  const params = { overwrite: "false", public_id: publicId, timestamp: Math.floor(Date.now() / 1000), transformation: "c_limit,w_1600,h_1600" };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const signature = createHash("sha1").update(toSign + env.CLOUDINARY_API_SECRET).digest("hex");
  const form = new FormData();
  for (const [k, v] of Object.entries(params)) form.set(k, String(v));
  form.set("file", url);
  form.set("api_key", env.CLOUDINARY_API_KEY);
  form.set("signature", signature);
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: form });
    const j = await res.json().catch(() => ({}));
    if (res.ok) return j.secure_url;
    if (j.error?.message?.includes("already exists")) return null; // handled by cache normally
    if (res.status < 500 && res.status !== 429) throw new Error(j.error?.message ?? res.statusText);
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
  throw new Error("upload failed after retries");
}

if (!process.argv.includes("--no-images")) {
  if (!env.CLOUDINARY_API_SECRET) throw new Error("Cloudinary env vars missing");
  const todo = data.products.filter((p) => !p.images || p.images.length < Math.min(p.source_images.length, 6));
  console.log(`Uploading images for ${todo.length} products…`);
  let done = 0;
  const work = async () => {
    while (todo.length) {
      const p = todo.shift();
      const out = [];
      for (const [i, src] of p.source_images.entries()) {
        try {
          const u = await upload(src, `kns/products/${p.slug}-${i + 1}`);
          if (u) out.push(u);
        } catch (e) {
          console.warn(`  ! ${p.slug} image ${i + 1}: ${e.message}`);
        }
      }
      p.images = out;
      save();
      process.stdout.write(`  ${++done} ${p.slug} (${out.length} images)\n`);
    }
  };
  await Promise.all(Array.from({ length: 4 }, work));
}

// ---------- Supabase ----------
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = ({ error }, what) => {
  if (error) throw new Error(`${what}: ${error.message}`);
};

must(
  await db.from("categories").upsert(
    CATEGORIES.map((c, i) => ({ slug: c.slug, name: c.name, description: c.description, intro: c.intro, sort_order: i + 1 })),
    { onConflict: "slug" },
  ),
  "categories",
);
const brands = [...new Set(data.products.map((p) => brandName(p.brand)))];
must(await db.from("brands").upsert(brands.map((name) => ({ slug: slugify(name), name })), { onConflict: "slug" }), "brands");

const [{ data: cats }, { data: brs }] = await Promise.all([db.from("categories").select("id,slug"), db.from("brands").select("id,slug")]);
const catId = Object.fromEntries(cats.map((c) => [c.slug, c.id]));
const brandId = Object.fromEntries(brs.map((b) => [b.slug, b.id]));

const featuredPerCat = {};
const usedNames = new Set();
const rows = data.products
  .filter((p) => p.images?.length || process.argv.includes("--no-images"))
  .map((p) => {
    const b = brandName(p.brand);
    featuredPerCat[p.category] = (featuredPerCat[p.category] ?? 0) + 1;
    let name = displayName(p);
    if (usedNames.has(name.toLowerCase())) name = `${name} – ${p.sku}`; // same model, different colour/SKU
    usedNames.add(name.toLowerCase());
    return {
      slug: p.slug,
      name: name.slice(0, 200),
      sku: p.sku,
      category_id: catId[p.category],
      brand_id: brandId[slugify(b)],
      short_description: p.short_description || null,
      description: p.description,
      specs: p.specs,
      images: p.images ?? [],
      in_stock: true,
      featured: featuredPerCat[p.category] <= 2,
      is_active: true,
    };
  });
for (let i = 0; i < rows.length; i += 100) must(await db.from("products").upsert(rows.slice(i, i + 100), { onConflict: "slug" }), "products");
console.log(`Upserted ${CATEGORIES.length} categories, ${brands.length} brands, ${rows.length} products.`);

// Refresh the live site's cache if it is running / deployed.
if (env.REVALIDATE_SECRET && env.NEXT_PUBLIC_SITE_URL) {
  const r = await fetch(`${env.NEXT_PUBLIC_SITE_URL}/api/revalidate`, { method: "POST", headers: { Authorization: `Bearer ${env.REVALIDATE_SECRET}` } }).catch(() => null);
  console.log("Revalidate:", r?.status ?? "site not reachable (cache refreshes within the hour)");
}
