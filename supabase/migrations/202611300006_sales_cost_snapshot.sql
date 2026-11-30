-- Cost snapshot for new sales. Existing sales remain explicitly not calculated.
alter table public.sales
  add column if not exists total_cost numeric(14,2),
  add column if not exists gross_profit numeric(14,2),
  add column if not exists cost_status text not null default 'not_calculated_cost_missing';

alter table public.sales drop constraint if exists sales_cost_status_check;
alter table public.sales add constraint sales_cost_status_check check (cost_status in ('calculated','not_calculated_cost_missing'));

alter table public.sale_items
  add column if not exists line_cost numeric(14,2),
  add column if not exists unit_cost numeric(14,4);

create or replace function public.record_sale_with_cost(
  p_client_token uuid,
  p_payment_method text,
  p_amount_received numeric,
  p_items jsonb
) returns table (
  sale_id uuid,
  receipt_number text,
  subtotal numeric,
  change_amount numeric,
  stock_status text,
  already_recorded boolean
)
language plpgsql security definer set search_path = ''
as $$
declare
  v_result record;
  v_sale public.sales;
  v_item record;
  v_recipe record;
  v_inventory public.inventory_items;
  v_option record;
  v_topping jsonb;
  v_quantity numeric;
  v_portions integer;
  v_required numeric;
  v_item_cost numeric(14,4);
  v_total_cost numeric(14,4) := 0;
  v_cost_ready boolean := true;
begin
  select * into v_result from public.record_sale(p_client_token, p_payment_method, p_amount_received, p_items);
  if v_result.already_recorded then
    return query select v_result.sale_id, v_result.receipt_number, v_result.subtotal, v_result.change_amount, v_result.stock_status, true;
    return;
  end if;

  select * into v_sale from public.sales where id = v_result.sale_id for update;
  for v_item in select si.* from public.sale_items as si where si.sale_id = v_sale.id loop
    v_item_cost := 0;
    if pg_catalog.to_regclass('public.recipe_items') is null then
      v_cost_ready := false;
    else
      select count(*) into v_required from public.recipe_items where product_id = v_item.product_id;
      if v_required = 0 then v_cost_ready := false; end if;
      for v_recipe in select r.quantity, r.inventory_item_id from public.recipe_items r where r.product_id = v_item.product_id loop
        select * into v_inventory from public.inventory_items where id = v_recipe.inventory_item_id;
        if v_inventory.cost_per_unit is null then v_cost_ready := false; else v_item_cost := v_item_cost + (v_recipe.quantity * v_item.quantity * v_inventory.cost_per_unit); end if;
      end loop;
    end if;

    if pg_catalog.to_regclass('public.packaging_recipe_items') is null then
      v_cost_ready := false;
    else
      select count(*) into v_required from public.packaging_recipe_items where product_id = v_item.product_id;
      if v_required = 0 then v_cost_ready := false; end if;
      for v_recipe in select r.quantity, r.inventory_item_id from public.packaging_recipe_items r where r.product_id = v_item.product_id loop
        select * into v_inventory from public.inventory_items where id = v_recipe.inventory_item_id;
        if v_inventory.cost_per_unit is null then v_cost_ready := false; else v_item_cost := v_item_cost + (v_recipe.quantity * v_item.quantity * v_inventory.cost_per_unit); end if;
      end loop;
    end if;

    if pg_catalog.to_regclass('public.topping_options') is null then
      if jsonb_array_length(coalesce(v_item.topping_selections, '[]'::jsonb)) > 0 then v_cost_ready := false; end if;
    else
      for v_topping in select * from jsonb_array_elements(coalesce(v_item.topping_selections, '[]'::jsonb)) loop
        v_portions := (v_topping->>'portions')::integer;
        select * into v_option from public.topping_options where product_id = v_item.product_id and inventory_item_id = (v_topping->>'inventory_item_id')::uuid and is_active;
        if not found then v_cost_ready := false; continue; end if;
        select * into v_inventory from public.inventory_items where id = v_option.inventory_item_id;
        if v_inventory.cost_per_unit is null or v_inventory.unit not in ('g','kg') then v_cost_ready := false;
        else
          v_required := v_option.portion_grams * v_portions;
          v_item_cost := v_item_cost + (case when v_inventory.unit = 'kg' then v_required / 1000 else v_required end * v_item.quantity * v_inventory.cost_per_unit);
        end if;
      end loop;
    end if;

    v_total_cost := v_total_cost + v_item_cost;
    update public.sale_items set line_cost = round(v_item_cost, 2), unit_cost = case when v_item.quantity > 0 then round(v_item_cost / v_item.quantity, 4) else null end where id = v_item.id;
  end loop;

  if v_cost_ready then
    update public.sales set total_cost = round(v_total_cost, 2), gross_profit = round(v_sale.subtotal - v_total_cost, 2), cost_status = 'calculated' where id = v_sale.id;
  else
    update public.sales set total_cost = null, gross_profit = null, cost_status = 'not_calculated_cost_missing' where id = v_sale.id;
  end if;
  return query select v_result.sale_id, v_result.receipt_number, v_result.subtotal, v_result.change_amount, v_result.stock_status, false;
end;
$$;

revoke all on function public.record_sale_with_cost(uuid,text,numeric,jsonb) from public, anon;
grant execute on function public.record_sale_with_cost(uuid,text,numeric,jsonb) to authenticated;
