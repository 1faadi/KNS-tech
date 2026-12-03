-- Better search relevance.
-- 1) Category description joins the searchable text ("switches, routers…" for Networking).
-- 2) search_rank: name/brand/category hits rank above spec-only hits, used to order results.
create or replace function products_set_search() returns trigger language plpgsql as $$
declare
  cat text;
  cat_name text;
  brand text;
begin
  select concat_ws(' ', name, description), name into cat, cat_name from categories where id = new.category_id;
  select name into brand from brands where id = new.brand_id;
  new.search := lower(concat_ws(' ',
    new.name, new.sku, new.short_description, brand, cat,
    (select string_agg(key || ' ' || value, ' ') from jsonb_each_text(coalesce(new.specs, '{}'::jsonb)))
  ));
  -- "primary" text: what the product IS (no specs). Used for ranking.
  -- category NAME only: descriptions mention other brands ("Dell, HP, Lenovo")
  new.search_primary := lower(concat_ws(' ', new.name, new.sku, brand, cat_name));
  return new;
end $$;

alter table products add column if not exists search_primary text;

-- Category description changes should refresh product search text too.
create or replace function touch_products_search() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'brands' and new.name is distinct from old.name then
    update products set search = null where brand_id = new.id;
  elsif tg_table_name = 'categories' and (new.name is distinct from old.name or new.description is distinct from old.description) then
    update products set search = null where category_id = new.id;
  end if;
  return new;
end $$;

update products set search = null; -- backfill both columns
