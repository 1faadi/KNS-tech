// Phase 1: build data/catalog.json from Open Icecat (free reseller product-data feed:
// official names, model numbers, specs, marketing text and manufacturer images).
//
//   node scripts/catalog/collect.mjs            # crawl from seeds, ~30 products per category
//   node scripts/catalog/collect.mjs --per 50   # bigger catalog
//
// Starts from seed models per category, then follows Icecat's "related products" links,
// keeping products whose Icecat category maps to one of ours. Re-runnable: merges into the file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { CATEGORIES, ICECAT_TO_OURS, SEEDS } from "./config.mjs";

const PER = Number(process.argv[process.argv.indexOf("--per") + 1]) || 30;
const MAX_REQUESTS = Number(process.env.MAX_REQUESTS) || 4000;
const OUT = new URL("../../data/catalog.json", import.meta.url);
const API = "https://live.icecat.biz/api?UserName=openIcecat-live&Language=en";

const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { products: [] };
const bySku = new Map(existing.products.map((p) => [`${p.brand}|${p.sku}`.toLowerCase(), p]));
const counts = Object.fromEntries(CATEGORIES.map((c) => [c.slug, 0]));
for (const p of existing.products) counts[p.category] = (counts[p.category] ?? 0) + 1;

const seen = new Set();
const queue = [];
for (const [cat, list] of Object.entries(SEEDS)) for (const [brand, code] of list) queue.push({ brand, code, depth: 0, hint: cat });

let requests = 0;
const catName = new Map(); // Icecat CategoryID -> name, learned as we fetch
const perBase = new Map(); // max 2 configurations of the same model
for (const p of existing.products) if (p.base) perBase.set(p.base.toLowerCase(), (perBase.get(p.base.toLowerCase()) ?? 0) + 1);
const strip = (html = "") =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h\d)>/gi, "\n")
    .replace(/<li>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
const slugify = (s) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/["'®™]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");

async function fetchProduct(brand, code) {
  requests++;
  const url = `${API}&Brand=${encodeURIComponent(brand)}&ProductCode=${encodeURIComponent(code)}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (res.status === 429) { await new Promise((r) => setTimeout(r, 3000 * (attempt + 1))); continue; }
      const j = await res.json();
      return j.data?.GeneralInfo ? j.data : null;
    } catch {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return null;
}

function normalize(d, ours) {
  const g = d.GeneralInfo;
  const brand = g.Brand;
  const sku = g.BrandPartCode;
  // Clean base name, e.g. "DELL Latitude 5440" (Icecat's generated international title)
  let base = (g.TitleInfo?.GeneratedIntTitle || `${brand} ${g.ProductFamily?.Value ?? ""} ${g.ProductName || sku}`)
    .split(",")[0]
    .replace(/[®™]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const dup = new RegExp(`^(${brand})\\s+\\1\\b`, "i"); // "HP HP ..." -> "HP ..."
  base = base.replace(dup, "$1");
  if (!base.toLowerCase().startsWith(brand.toLowerCase())) base = `${brand} ${base}`;
  if (base.length > 90) base = base.slice(0, 90).replace(/\s+\S*$/, "");
  // Short configuration tag for PCs/laptops: CPU, RAM, SSD from the full title
  const t = (g.Title ?? "").replace(/[®™]/g, "");
  const cpu = t.match(/\b(i[3579]-\d{4,5}[A-Z]*|Ultra [579] \d{3}[A-Z]*|Ryzen [3579] (PRO )?\d{4}[A-Z]*|Celeron \w+|N\d{3,4})\b/)?.[0];
  const ram = t.match(/\b(\d{1,3}) GB (DDR|LPDDR)/)?.[1];
  const ssd = t.match(/\b(\d+ (GB|TB)) SSD/)?.[1];
  const variant = [cpu, ram && `${ram}GB`, ssd && `${ssd.replace(" ", "")} SSD`].filter(Boolean).join(", ");
  const specs = {};
  for (const grp of d.FeaturesGroups ?? []) {
    for (const f of grp.Features ?? []) {
      const k = f.Feature?.Name?.Value;
      const v = f.PresentationValue;
      if (k && v && !specs[k] && v.length <= 120) specs[k] = v;
      if (Object.keys(specs).length >= 16) break;
    }
    if (Object.keys(specs).length >= 16) break;
  }
  const gallery = (d.Gallery ?? [])
    .sort((a, b) => (a.No ?? 0) - (b.No ?? 0))
    .map((x) => x.Pic || x.Pic500x500)
    .filter(Boolean);
  const images = [...new Set([d.Image?.HighPic, ...gallery].filter(Boolean))].slice(0, 6);
  const short =
    g.SummaryDescription?.ShortSummaryDescription?.replace(/^[^,]*,\s*/, "") ||
    g.Description?.MiddleDesc ||
    "";
  return {
    category: ours,
    brand,
    base,
    name: variant ? `${base} (${variant})` : base,
    sku,
    short_description: strip(short).slice(0, 300),
    description: strip(g.Description?.LongDesc ?? "").slice(0, 6000) || null,
    specs,
    source_images: images,
    icecat_id: g.IcecatId,
    icecat_title: g.Title,
  };
}

async function worker() {
  while (queue.length && requests < MAX_REQUESTS) {
    const item = queue.shift();
    const key = `${item.brand}|${item.code}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const d = await fetchProduct(item.brand, item.code);
    if (!d) continue;
    const icecatCat = d.GeneralInfo.Category?.Name?.Value;
    catName.set(Number(d.GeneralInfo.Category?.CategoryID), icecatCat);
    const ours = ICECAT_TO_OURS[icecatCat];
    if (ours && counts[ours] < PER && !bySku.has(`${d.GeneralInfo.Brand}|${d.GeneralInfo.BrandPartCode}`.toLowerCase())) {
      const p = normalize(d, ours);
      const baseKey = p.base.toLowerCase();
      if (p.source_images.length && (perBase.get(baseKey) ?? 0) < 2) {
        perBase.set(baseKey, (perBase.get(baseKey) ?? 0) + 1);
        bySku.set(`${p.brand}|${p.sku}`.toLowerCase(), p);
        counts[ours]++;
        process.stdout.write(`+ [${ours} ${counts[ours]}/${PER}] ${p.name} (${p.sku})\n`);
      }
    }
    // follow related products (prefer ones whose category still needs items)
    if (item.depth < 3) {
      for (const r of d.ProductRelated ?? []) {
        if (r.RelationTypeCode === "service" || /warranty|support|upgrade|care pack/i.test(r.ProductName ?? "")) continue;
        const known = catName.get(Number(r.CategoryID));
        if (known !== undefined) {
          const rc = ICECAT_TO_OURS[known];
          if (!rc || counts[rc] >= PER) continue; // category we don't sell, or already full
        }
        if (r.Brand && r.ProductCode) queue.push({ brand: r.Brand, code: r.ProductCode, depth: item.depth + 1 });
      }
    }
    if (Object.values(counts).every((n) => n >= PER)) break;
  }
}

await Promise.all(Array.from({ length: 4 }, worker));

// unique slugs: "brand model"; collisions get the SKU appended
const products = [...bySku.values()];
const taken = new Set();
for (const p of products) {
  let slug = slugify(p.name);
  if (taken.has(slug)) slug = slugify(`${p.name} ${p.sku}`);
  if (taken.has(slug)) slug = slugify(`${p.name} ${p.sku} ${p.icecat_id}`);
  p.slug = slug;
  taken.add(slug);
}
mkdirSync(new URL("../../data/", import.meta.url), { recursive: true });
writeFileSync(OUT, JSON.stringify({ generated: new Date().toISOString(), source: "Open Icecat", products }, null, 2));
console.log(`\n${products.length} products, ${requests} requests`, counts);
