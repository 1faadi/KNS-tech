-- Search also matches brand and category names ("hp laptop", "tp-link switch").
-- products.search becomes a trigger-maintained column (generated columns can't read other tables).

drop index if exists products_search_trgm;
alter table products drop column if exists search;
alter table products add column search text;

create or replace function products_set_search() returns trigger language plpgsql as $$
begin
  new.search := lower(concat_ws(' ',
    new.name, new.sku, new.short_description,
    (select name from brands where id = new.brand_id),
    (select name from categories where id = new.category_id)
  ));
  return new;
end $$;

drop trigger if exists products_search on products;
create trigger products_search before insert or update on products
  for each row execute function products_set_search();

-- Renaming a brand/category refreshes its products' search text.
create or replace function touch_products_search() returns trigger language plpgsql as $$
begin
  if new.name is distinct from old.name then
    if tg_table_name = 'brands' then
      update products set search = null where brand_id = new.id;
    else
      update products set search = null where category_id = new.id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists brands_touch_search on brands;
create trigger brands_touch_search after update on brands for each row execute function touch_products_search();
drop trigger if exists categories_touch_search on categories;
create trigger categories_touch_search after update on categories for each row execute function touch_products_search();

update products set search = null; -- fires the trigger to backfill
create index if not exists products_search_trgm on products using gin (search gin_trgm_ops);
