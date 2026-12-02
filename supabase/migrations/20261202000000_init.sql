-- Run once in Supabase SQL editor (or `supabase db push` as a migration).
-- Catalog is public-read. Leads are write-only through the Next.js server action (service role);
-- anon/authenticated clients can neither read nor insert leads directly.

create extension if not exists pg_trgm;

create table if not exists categories (
  id          bigint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  description text,                -- short line for cards / meta description
  intro       text,                -- longer SEO copy shown on the category landing page
  image_url   text,
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists brands (
  id         bigint generated always as identity primary key,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       text not null,
  logo_url   text,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id                bigint generated always as identity primary key,
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name              text not null,
  sku               text,
  category_id       bigint not null references categories(id) on delete restrict,
  brand_id          bigint references brands(id) on delete set null,
  short_description text,
  description       text,
  specs             jsonb  not null default '{}'::jsonb,   -- {"Processor": "Intel i5-1335U", ...}
  images            text[] not null default '{}',          -- Cloudinary / Supabase Storage URLs
  in_stock          boolean not null default true,
  featured          boolean not null default false,
  is_active         boolean not null default true,         -- hide without deleting
  search            text generated always as
                      (lower(name || ' ' || coalesce(sku, '') || ' ' || coalesce(short_description, ''))) stored,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists products_category_idx on products (category_id) where is_active;
create index if not exists products_brand_idx    on products (brand_id)    where is_active;
create index if not exists products_featured_idx on products (featured)    where is_active and featured;
create index if not exists products_search_trgm  on products using gin (search gin_trgm_ops);

create table if not exists leads (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  name         text not null check (char_length(name) between 2 and 80),
  phone        text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  product_id   bigint references products(id) on delete set null,
  product_name text check (char_length(product_name) <= 200),
  quantity     int  not null default 1 check (quantity between 1 and 100000),
  message      text check (char_length(message) <= 1000),
  source_url   text check (char_length(source_url) <= 500),
  ip_hash      text,
  status       text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'won', 'lost', 'spam'))
);
create index if not exists leads_created_idx on leads (created_at desc);
create index if not exists leads_ip_recent_idx on leads (ip_hash, created_at desc);

-- updated_at trigger
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists products_updated_at on products;
create trigger products_updated_at before update on products for each row execute function set_updated_at();

-- RLS
alter table categories enable row level security;
alter table brands     enable row level security;
alter table products   enable row level security;
alter table leads      enable row level security;

drop policy if exists "public read categories" on categories;
create policy "public read categories" on categories for select to anon, authenticated using (true);
drop policy if exists "public read brands" on brands;
create policy "public read brands" on brands for select to anon, authenticated using (true);
drop policy if exists "public read active products" on products;
create policy "public read active products" on products for select to anon, authenticated using (is_active);
-- leads: no policies => only service_role (server) can read/write.
