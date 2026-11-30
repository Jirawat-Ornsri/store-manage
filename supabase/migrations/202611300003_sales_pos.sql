-- Phase 2 POS. Sales are append-only records; product fields are snapshotted in sale_items.
create sequence if not exists public.sales_receipt_seq;

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  client_token uuid not null unique,
  payment_method text not null check (payment_method in ('cash','transfer')),
  subtotal numeric(14,2) not null check (subtotal >= 0),
  amount_received numeric(14,2) not null check (amount_received >= 0),
  change_amount numeric(14,2) not null check (change_amount >= 0),
  stock_status text not null check (stock_status in ('deducted','not_deducted_recipe_not_ready')),
  sold_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null,
  product_sku text not null,
  quantity numeric(14,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);

create index if not exists sales_sold_at_idx on public.sales(sold_at desc);
create index if not exists sales_receipt_number_idx on public.sales(receipt_number);
create index if not exists sale_items_sale_idx on public.sale_items(sale_id);

alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
revoke all on public.sales, public.sale_items from anon, authenticated;
grant select on public.sales, public.sale_items to authenticated;

drop policy if exists sales_owner_read on public.sales;
create policy sales_owner_read on public.sales for select to authenticated using (public.is_authorized_user());
drop policy if exists sale_items_owner_read on public.sale_items;
create policy sale_items_owner_read on public.sale_items for select to authenticated using (public.is_authorized_user());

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
  v_product public.products;
  v_quantity numeric;
  v_subtotal numeric(14,2) := 0;
  v_change numeric(14,2);
  v_receipt text;
  v_all_ready boolean := true;
  v_recipe_count integer;
  v_stock_status text;
  v_required numeric;
  v_recipe_unit text;
  v_inventory_id uuid;
  v_inventory public.inventory_items;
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

  -- Lock product rows while reading them so the snapshot and total are consistent.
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

  -- Stock deduction is all-or-nothing for the whole sale. No unit conversion is guessed.
  -- If the recipe migration has not been installed yet, treat recipes as not ready
  -- so a front-counter sale can still be recorded without changing stock.
  if pg_catalog.to_regclass('public.recipe_items') is null then
    v_all_ready := false;
  else
    for v_item in select * from jsonb_array_elements(p_items) loop
      v_quantity := (v_item->>'quantity')::numeric;
      select count(*) into v_recipe_count from public.recipe_items where product_id = (v_item->>'product_id')::uuid;
      if v_recipe_count = 0 then v_all_ready := false; continue; end if;
      for v_inventory_id, v_recipe_unit, v_required in
        select r.inventory_item_id, r.unit, r.quantity * v_quantity
        from public.recipe_items r
        where r.product_id = (v_item->>'product_id')::uuid
      loop
        select * into v_inventory from public.inventory_items where id = v_inventory_id;
        if v_inventory.is_active is not true or v_inventory.unit is null or v_recipe_unit <> v_inventory.unit or v_inventory.current_stock is null or v_inventory.current_stock < v_required then
          v_all_ready := false;
        end if;
      end loop;
    end loop;
  end if;

  v_stock_status := case when v_all_ready then 'deducted' else 'not_deducted_recipe_not_ready' end;
  v_receipt := 'RC-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('public.sales_receipt_seq')::text, 6, '0');
  insert into public.sales(receipt_number, client_token, payment_method, subtotal, amount_received, change_amount, stock_status)
    values (v_receipt, p_client_token, p_payment_method, v_subtotal, p_amount_received, v_change, v_stock_status)
    returning * into v_sale;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := (v_item->>'quantity')::numeric;
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid;
    insert into public.sale_items(sale_id, product_id, product_name, product_sku, quantity, unit_price, line_total)
      values (v_sale.id, v_product.id, v_product.name, v_product.sku, v_quantity, v_product.price, round(v_product.price * v_quantity, 2));
    if v_all_ready then
      insert into public.stock_movements(inventory_item_id, quantity_delta, movement_type, note, reference_id, created_by)
      select r.inventory_item_id, -(r.quantity * v_quantity), 'usage', 'ตัดจากการขาย ' || v_receipt, v_sale.id, auth.uid()
      from public.recipe_items r where r.product_id = v_product.id;
      update public.inventory_items i set current_stock = i.current_stock - x.required_quantity, updated_at = now()
      from (select r.inventory_item_id, sum(r.quantity * v_quantity) as required_quantity from public.recipe_items r where r.product_id = v_product.id group by r.inventory_item_id) x
      where i.id = x.inventory_item_id;
    end if;
  end loop;

  return query select v_sale.id, v_sale.receipt_number, v_sale.subtotal, v_sale.change_amount, v_sale.stock_status, false;
exception when unique_violation then
  select * into v_sale from public.sales where client_token = p_client_token;
  if found then
    return query select v_sale.id, v_sale.receipt_number, v_sale.subtotal, v_sale.change_amount, v_sale.stock_status, true;
  else raise; end if;
end;
$$;

revoke all on function public.record_sale(uuid,text,numeric,jsonb) from public, anon;
grant execute on function public.record_sale(uuid,text,numeric,jsonb) to authenticated;
