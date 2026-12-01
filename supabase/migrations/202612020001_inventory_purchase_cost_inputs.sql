-- Preserve the source values used to calculate cost_per_unit.
alter table public.inventory_items
  add column if not exists purchase_price numeric(14,2),
  add column if not exists purchase_quantity numeric(14,3);

alter table public.inventory_items
  drop constraint if exists inventory_purchase_price_check,
  drop constraint if exists inventory_purchase_quantity_check;

alter table public.inventory_items
  add constraint inventory_purchase_price_check check (purchase_price is null or purchase_price >= 0),
  add constraint inventory_purchase_quantity_check check (purchase_quantity is null or purchase_quantity > 0);

update public.inventory_items
set purchase_price = cost_per_unit,
    purchase_quantity = 1
where purchase_price is null and cost_per_unit is not null;

grant insert (name, category_id, unit, min_stock, cost_per_unit, purchase_price, purchase_quantity, is_active) on public.inventory_items to authenticated;
grant update (name, category_id, unit, min_stock, cost_per_unit, purchase_price, purchase_quantity, is_active, updated_at) on public.inventory_items to authenticated;
