-- Search also matches spec names/values ("switch" finds products with "Switch type: Unmanaged").
create or replace function products_set_search() returns trigger language plpgsql as $$
begin
  new.search := lower(concat_ws(' ',
    new.name, new.sku, new.short_description,
    (select name from brands where id = new.brand_id),
    (select name from categories where id = new.category_id),
    (select string_agg(key || ' ' || value, ' ') from jsonb_each_text(coalesce(new.specs, '{}'::jsonb)))
  ));
  return new;
end $$;

update products set search = null; -- re-run the trigger for every row
