-- Saving a brand without renaming it failed ("record new has no field description"): one condition
-- mixed both tables' columns. Check the table first, then its own columns.
create or replace function touch_products_search() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'brands' then
    if new.name is distinct from old.name then
      update products set search = null where brand_id = new.id;
    end if;
  elsif tg_table_name = 'categories' then
    if new.name is distinct from old.name or new.description is distinct from old.description then
      update products set search = null where category_id = new.id;
    end if;
  end if;
  return new;
end $$;
