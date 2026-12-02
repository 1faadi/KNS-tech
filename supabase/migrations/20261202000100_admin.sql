-- Admin panel: admins allowlist, admin write policies, lead notes, product image bucket.

create table if not exists admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now()
);
alter table admins enable row level security;

-- security definer so policies can call it without recursive RLS on admins
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

drop policy if exists "admins read admins" on admins;
create policy "admins read admins" on admins for select to authenticated using ((select public.is_admin()));
-- inserts/deletes on admins go through the service role (Team page / create-admin script)

drop policy if exists "admin write categories" on categories;
create policy "admin write categories" on categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin write brands" on brands;
create policy "admin write brands" on brands for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin all products" on products;
create policy "admin all products" on products for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table leads add column if not exists notes text check (char_length(notes) <= 4000);
alter table leads add column if not exists updated_at timestamptz;
create index if not exists leads_status_idx on leads (status, created_at desc);

drop policy if exists "admin read leads" on leads;
create policy "admin read leads" on leads for select to authenticated using ((select public.is_admin()));
drop policy if exists "admin update leads" on leads;
create policy "admin update leads" on leads for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin delete leads" on leads;
create policy "admin delete leads" on leads for delete to authenticated using ((select public.is_admin()));

-- Product images (public read, admin write). 5 MB, common web formats.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "admin update product images" on storage.objects;
create policy "admin update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
