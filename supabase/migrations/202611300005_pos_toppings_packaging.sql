-- POS now receives topping selections and deducts base, toppings, and packaging atomically.
alter table public.sale_items
  add column if not exists topping_selections jsonb not null default '[]'::jsonb;

create or replace function public.record_sale(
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
  v_sale public.sales;
  v_item jsonb;
  v_topping jsonb;
  v_product public.products;
  v_inventory public.inventory_items;
  v_quantity numeric;
  v_portions integer;
  v_required_portions integer;
  v_selected_portions integer;
  v_recipe_count integer;
  v_subtotal numeric(14,2) := 0;
  v_change numeric(14,2);
  v_receipt text;
  v_all_ready boolean := true;
  v_stock_status text;
  v_required numeric;
  v_recipe_unit text;
  v_inventory_id uuid;
  v_option_exists boolean;
begin
  if not public.is_authorized_user() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_client_token is null then raise exception 'client token is required'; end if;
  if p_payment_method not in ('cash','transfer') then raise exception 'invalid payment method'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'at least one sale item is required'; end if;

  select * into v_sale from public.sales where client_token = p_client_token;
  if found then
    return query select v_sale.id, v_sale.receipt_number, v_sale.subtotal, v_sale.change_amount, v_sale.stock_status, true;
    return;
  end if;
  if p_amount_received is null or p_amount_received < 0 then raise exception 'invalid amount received'; end if;

  -- Snapshot active products and calculate the payment total.
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::numeric;
    if v_quantity is null or v_quantity <= 0 then raise exception 'invalid item quantity'; end if;
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid and is_active for update;
    if not found then raise exception 'active product not found'; end if;
    v_subtotal := v_subtotal + round(v_product.price * v_quantity, 2);
  end loop;
  if v_subtotal <= 0 then raise exception 'sale total must be greater than zero'; end if;
  if p_payment_method = 'cash' and p_amount_received < v_subtotal then raise exception 'cash received is insufficient'; end if;
  if p_payment_method = 'transfer' and p_amount_received <> v_subtotal then raise exception 'transfer amount must equal sale total'; end if;
  v_change := case when p_payment_method = 'cash' then p_amount_received - v_subtotal else 0 end;

  -- Base recipes are required for every product. Missing recipe data is a safe, non-deducted sale.
  if pg_catalog.to_regclass('public.recipe_items') is null then
    v_all_ready := false;
  else
    for v_item in select * from jsonb_array_elements(p_items) loop
      v_quantity := (v_item->>'quantity')::numeric;
      select count(*) into v_recipe_count from public.recipe_items where product_id = (v_item->>'product_id')::uuid;
      if v_recipe_count = 0 then v_all_ready := false; continue; end if;
      for v_inventory_id, v_recipe_unit, v_required in
        select r.inventory_item_id, r.unit, r.quantity * v_quantity from public.recipe_items r where r.product_id = (v_item->>'product_id')::uuid
      loop
        select * into v_inventory from public.inventory_items where id = v_inventory_id for update;
        if v_inventory.is_active is not true or v_inventory.unit is null or v_recipe_unit <> v_inventory.unit or v_inventory.current_stock is null or v_inventory.current_stock < v_required then v_all_ready := false; end if;
      end loop;
    end loop;
  end if;

  -- Validate topping selections and required portions. Toppings are stored in grams and converted to kg for stock.
  if pg_catalog.to_regclass('public.topping_options') is null or pg_catalog.to_regclass('public.product_recipe_settings') is null then
    if exists (select 1 from jsonb_array_elements(p_items) x where jsonb_array_length(coalesce(x->'toppings','[]'::jsonb)) > 0) then v_all_ready := false; end if;
  else
    for v_item in select * from jsonb_array_elements(p_items) loop
      select coalesce(required_topping_portions, 0) into v_required_portions from public.product_recipe_settings where product_id = (v_item->>'product_id')::uuid;
      v_required_portions := coalesce(v_required_portions, 0);
      select coalesce(sum((x->>'portions')::integer), 0) into v_selected_portions from jsonb_array_elements(coalesce(v_item->'toppings','[]'::jsonb)) x;
      if v_selected_portions <> v_required_portions then v_all_ready := false; end if;
      for v_topping in select * from jsonb_array_elements(coalesce(v_item->'toppings','[]'::jsonb)) loop
        v_inventory_id := (v_topping->>'inventory_item_id')::uuid;
        v_portions := (v_topping->>'portions')::integer;
        if v_portions is null or v_portions <= 0 then v_all_ready := false; continue; end if;
        select exists (select 1 from public.topping_options t where t.product_id = (v_item->>'product_id')::uuid and t.inventory_item_id = v_inventory_id and t.is_active) into v_option_exists;
        if not v_option_exists then v_all_ready := false; continue; end if;
        select * into v_inventory from public.inventory_items where id = v_inventory_id for update;
        select portion_grams * v_portions into v_required from public.topping_options where product_id = (v_item->>'product_id')::uuid and inventory_item_id = v_inventory_id and is_active;
        if v_inventory.unit not in ('g','kg') or v_inventory.current_stock is null or v_inventory.current_stock < (case when v_inventory.unit = 'kg' then v_required / 1000 else v_required end * v_quantity) then v_all_ready := false; end if;
      end loop;
    end loop;
  end if;

  -- Packaging is required when packaging recipe data exists for the product.
  if pg_catalog.to_regclass('public.packaging_recipe_items') is not null then
    for v_item in select * from jsonb_array_elements(p_items) loop
      select count(*) into v_recipe_count from public.packaging_recipe_items where product_id = (v_item->>'product_id')::uuid;
      if v_recipe_count = 0 then v_all_ready := false; continue; end if;
      v_quantity := (v_item->>'quantity')::numeric;
      for v_inventory_id, v_recipe_unit, v_required in
        select r.inventory_item_id, r.unit, r.quantity * v_quantity from public.packaging_recipe_items r where r.product_id = (v_item->>'product_id')::uuid
      loop
        select * into v_inventory from public.inventory_items where id = v_inventory_id for update;
        if v_inventory.is_active is not true or v_inventory.unit is null or v_recipe_unit <> v_inventory.unit or v_inventory.current_stock is null or v_inventory.current_stock < v_required then v_all_ready := false; end if;
      end loop;
    end loop;
  end if;

  v_stock_status := case when v_all_ready then 'deducted' else 'not_deducted_recipe_not_ready' end;
  v_receipt := 'RC-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('public.sales_receipt_seq')::text, 6, '0');
  insert into public.sales(receipt_number, client_token, payment_method, subtotal, amount_received, change_amount, stock_status)
    values (v_receipt, p_client_token, p_payment_method, v_subtotal, p_amount_received, v_change, v_stock_status) returning * into v_sale;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::numeric;
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid;
    insert into public.sale_items(sale_id, product_id, product_name, product_sku, quantity, unit_price, line_total, topping_selections)
      values (v_sale.id, v_product.id, v_product.name, v_product.sku, v_quantity, v_product.price, round(v_product.price * v_quantity, 2), coalesce(v_item->'toppings','[]'::jsonb));
    if v_all_ready then
      insert into public.stock_movements(inventory_item_id, quantity_delta, movement_type, note, reference_id, created_by)
        select r.inventory_item_id, -(r.quantity * v_quantity), 'usage', 'ตัด Base Recipe จากการขาย ' || v_receipt, v_sale.id, auth.uid() from public.recipe_items r where r.product_id = v_product.id;
      update public.inventory_items i set current_stock = i.current_stock - x.required_quantity, updated_at = now()
        from (select r.inventory_item_id, sum(r.quantity * v_quantity) required_quantity from public.recipe_items r where r.product_id = v_product.id group by r.inventory_item_id) x where i.id = x.inventory_item_id;
      insert into public.stock_movements(inventory_item_id, quantity_delta, movement_type, note, reference_id, created_by)
        select r.inventory_item_id, -(r.quantity * v_quantity), 'usage', 'ตัด Packaging Recipe จากการขาย ' || v_receipt, v_sale.id, auth.uid() from public.packaging_recipe_items r where r.product_id = v_product.id;
      update public.inventory_items i set current_stock = i.current_stock - x.required_quantity, updated_at = now()
        from (select r.inventory_item_id, sum(r.quantity * v_quantity) required_quantity from public.packaging_recipe_items r where r.product_id = v_product.id group by r.inventory_item_id) x where i.id = x.inventory_item_id;
      for v_topping in select * from jsonb_array_elements(coalesce(v_item->'toppings','[]'::jsonb)) loop
        v_inventory_id := (v_topping->>'inventory_item_id')::uuid;
        v_portions := (v_topping->>'portions')::integer;
        select portion_grams * v_portions into v_required from public.topping_options where product_id = v_product.id and inventory_item_id = v_inventory_id and is_active;
        insert into public.stock_movements(inventory_item_id, quantity_delta, movement_type, note, reference_id, created_by)
          select v_inventory_id, -(case when i.unit = 'kg' then v_required / 1000 else v_required end * v_quantity), 'usage', 'ตัด Topping จากการขาย ' || v_receipt, v_sale.id, auth.uid() from public.inventory_items i where i.id = v_inventory_id;
        update public.inventory_items i set current_stock = i.current_stock - (case when i.unit = 'kg' then v_required / 1000 else v_required end * v_quantity), updated_at = now() where i.id = v_inventory_id;
      end loop;
    end if;
  end loop;
  return query select v_sale.id, v_sale.receipt_number, v_sale.subtotal, v_sale.change_amount, v_sale.stock_status, false;
exception when unique_violation then
  select * into v_sale from public.sales where client_token = p_client_token;
  if found then return query select v_sale.id, v_sale.receipt_number, v_sale.subtotal, v_sale.change_amount, v_sale.stock_status, true; else raise; end if;
end;
$$;

revoke all on function public.record_sale(uuid,text,numeric,jsonb) from public, anon;
grant execute on function public.record_sale(uuid,text,numeric,jsonb) to authenticated;
