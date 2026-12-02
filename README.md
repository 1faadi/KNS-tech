# IT Product Catalogue (no prices → WhatsApp quote)

Next.js 16 (App Router, Cache Components) + Supabase + Tailwind v4. Images: any URL from Cloudinary or Supabase Storage.

## How a lead flows

1. Visitor clicks **Get Price** (card) / **Get Latest Price & Discount** (product page) / contact form.
2. Native `<dialog>` form: name, phone, quantity, details (product prefilled).
3. Server action `submitLead` (`src/app/actions.ts`) validates, checks honeypot + rate limit (5 per IP per 10 min, IP stored hashed), inserts into `leads`.
4. Browser is sent to `wa.me/<your number>` with a pre-filled message (product, qty, name, phone, page link, lead ref).
5. Optional email alert via Resend runs *after* the response (`after()`), so it never slows the redirect.

If the DB insert fails, the customer still reaches WhatsApp with full details. No lead is lost.

## Setup

```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

Without Supabase env vars the site runs on built-in sample data (`src/lib/sample-data.ts`), so you can demo it immediately.

**Supabase (production):**
1. Create a project. Run the two files in `supabase/migrations/` in order (SQL editor, or `npx supabase link && npx supabase db push`). Optionally run `supabase/seed.sql` for demo products.
2. Auth → URL Configuration: Site URL = your domain; add `https://<domain>/auth/confirm` to Redirect URLs (password reset links).
3. Put URL, anon key and service-role key in `.env.local` / hosting env.
4. Create the first admin: `npm run admin:create -- owner@example.pk 'strong-password'`, then sign in at `/admin`.

**Local Supabase (optional):** `npx supabase start` (needs Docker) applies migrations + seed; copy the printed keys into `.env.local`.

**Instant updates:** admin edits refresh the public site immediately. If you also edit rows directly in Supabase, add a Database Webhook on `products`, `categories`, `brands` → `POST https://<site>/api/revalidate` with header `Authorization: Bearer <REVALIDATE_SECRET>`.

**Branding:** KNS Technologies / Kethwaal & Sons. Name, slogan and contact details live in `src/config/site.ts` (env vars override). Wordmark: `src/components/Logo.tsx`; favicon: `src/app/icon.svg`; brand purple scale (`brand-50…950`) in `src/app/globals.css`.

## Admin panel (`/admin`)

Supabase Auth email + password. Access = row in `admins`; checked on every page/action (`requireAdmin`) and again by RLS (`is_admin()`), so the anon key alone can't read leads or edit the catalogue.

| Page | What it does |
| --- | --- |
| Dashboard | New / 24h / 7-day lead counts, live / hidden / out-of-stock products, latest leads |
| Leads | Filter by status, search, quick status change, open lead → notes, "Reply on WhatsApp", delete, CSV export |
| Products | Search/filter, one-click visible / stock / featured toggles, create/edit with specs editor and images (upload to Supabase Storage or paste Cloudinary URLs, reorder, remove), delete (also deletes uploaded images) |
| Categories / Brands | Create, edit (incl. SEO landing text), delete (blocked while a category still has products) |
| Team | Add admin (email + temporary password), remove admin (can't remove yourself or the last admin) |
| Account | Change password. "Forgot password?" on the login page emails a reset link |

## Product catalogue import (Icecat → Cloudinary → Supabase)

Products come from **Open Icecat**, the free manufacturer product-data feed for resellers: official names, part numbers, specs, marketing text and images.

```bash
npm run catalog:collect -- --per 30   # crawl Icecat from seed models -> data/catalog.json
npm run catalog:seed                   # upload images to Cloudinary (kns/products/*), upsert into Supabase
```

- Add models to `scripts/catalog/config.mjs` (`SEEDS`), or map more Icecat categories in `ICECAT_TO_OURS`, then re-run both. Both steps are resumable and upsert by slug.
- Free Icecat covers Dell, HP, TP-Link, Epson, Samsung, Kingston, Seagate, Eaton, Acer, D-Link and more. Cisco, Logitech, Hikvision and some others need a paid Icecat account; add those by hand in the admin.
- Needs `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` in `.env.local`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Hero, search, categories, featured, how-it-works |
| `/products?q=&category=&brand=&page=` | Full catalogue, search + filters (canonical `/products`) |
| `/category/[slug]` | SEO landing page per category (+ brand filter) |
| `/brands/[slug]` | SEO landing page per brand |
| `/products/[slug]` | Product detail, specs, related, Product + Breadcrumb JSON-LD |
| `/contact` | General / bulk enquiry form |
| `/sitemap.xml`, `/robots.txt` | Generated from DB |
| `POST /api/revalidate` | Cache purge (secret) |

## Tests

```bash
npm test           # 67 unit tests: lead + admin form validation, slugs, CSV export safety, redirects, WhatsApp message
npm run test:e2e   # build + public scenarios × desktop & mobile, plus admin scenarios when Supabase env is set
npm run lint
npm run typecheck
```

## Notes

- Product JSON-LD has no `offers` (no public price), so Google shows normal results, not price rich-snippets. Expected.
- Unknown product slugs return a real 404 (`ensureStatic = "navigation"`). Unknown category/brand slugs return noindex on first hit, cached 404 after.
- Sitemap holds up to 10k products; split with `generateSitemaps()` past that.
