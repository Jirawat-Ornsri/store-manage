-- Core store data. Apply only after verifying the Supabase project ref in Dashboard.
create extension if not exists pgcrypto;

create table if not exists public.authorized_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_authorized_user()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.authorized_users u where u.user_id = (select auth.uid()));
$$;
revoke all on function public.is_authorized_user() from public, anon;
grant execute on function public.is_authorized_user() to authenticated;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  category_id uuid not null references public.categories(id) on delete restrict,
  unit text check (unit is null or unit in ('kg','g','L','ml','pack','piece')),
  current_stock numeric(14,3) check (current_stock is null or current_stock >= 0),
  min_stock numeric(14,3) check (min_stock is null or min_stock >= 0),
  cost_per_unit numeric(14,4) check (cost_per_unit is null or cost_per_unit >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint inventory_item_name_per_category unique (category_id, name)
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku ~ '^[A-Z0-9][A-Z0-9_-]{0,39}$'),
  name text not null check (length(btrim(name)) between 1 and 120),
  price numeric(12,2) not null check (price >= 0),
  unit text not null default 'แก้ว',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references public.inventory_items(id) on delete restrict,
  quantity_delta numeric(14,3) not null check (quantity_delta <> 0),
  movement_type text not null check (movement_type in ('opening_balance','purchase','usage','waste','adjustment')),
  note text check (note is null or length(note) <= 500),
  reference_id uuid,
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint stock_movement_direction check (
    (movement_type in ('opening_balance','purchase') and quantity_delta > 0)
    or (movement_type in ('usage','waste') and quantity_delta < 0)
    or movement_type = 'adjustment'
  )
);

create index if not exists inventory_items_category_idx on public.inventory_items(category_id);
create index if not exists inventory_items_active_name_idx on public.inventory_items(is_active, name);
create index if not exists stock_movements_item_created_idx on public.stock_movements(inventory_item_id, created_at desc);
create index if not exists products_active_name_idx on public.products(is_active, name);

alter table public.authorized_users enable row level security;
alter table public.categories enable row level security;
alter table public.inventory_items enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;

revoke all on public.authorized_users, public.categories, public.inventory_items, public.products, public.stock_movements from anon, authenticated;
grant select, insert, update, delete on public.categories, public.products to authenticated;
grant select, delete on public.inventory_items to authenticated;
grant insert (name, category_id, unit, min_stock, cost_per_unit, is_active) on public.inventory_items to authenticated;
grant update (name, category_id, unit, min_stock, cost_per_unit, is_active, updated_at) on public.inventory_items to authenticated;
grant select on public.stock_movements to authenticated;

drop policy if exists categories_owner_all on public.categories;
create policy categories_owner_all on public.categories for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
drop policy if exists inventory_owner_read on public.inventory_items;
create policy inventory_owner_read on public.inventory_items for select to authenticated using (public.is_authorized_user());
drop policy if exists inventory_owner_insert on public.inventory_items;
create policy inventory_owner_insert on public.inventory_items for insert to authenticated with check (public.is_authorized_user());
drop policy if exists inventory_owner_update on public.inventory_items;
create policy inventory_owner_update on public.inventory_items for update to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
drop policy if exists inventory_owner_delete on public.inventory_items;
create policy inventory_owner_delete on public.inventory_items for delete to authenticated using (public.is_authorized_user());
drop policy if exists products_owner_all on public.products;
create policy products_owner_all on public.products for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
drop policy if exists stock_movements_owner_read on public.stock_movements;
create policy stock_movements_owner_read on public.stock_movements for select to authenticated using (public.is_authorized_user());

create or replace function public.record_stock_movement(
  p_inventory_item_id uuid,
  p_quantity_delta numeric,
  p_movement_type text,
  p_note text default null
) returns public.stock_movements
language plpgsql security definer set search_path = ''
as $$
declare
  v_item public.inventory_items;
  v_movement public.stock_movements;
begin
  if not public.is_authorized_user() then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_quantity_delta is null or p_quantity_delta = 0 then raise exception 'quantity must be non-zero'; end if;
  select * into v_item from public.inventory_items where id = p_inventory_item_id for update;
  if not found then raise exception 'inventory item not found'; end if;
  if v_item.current_stock is null and p_movement_type <> 'opening_balance' then
    raise exception 'record an opening balance before other movements';
  end if;
  if v_item.current_stock is not null and p_movement_type = 'opening_balance' then
    raise exception 'opening balance already exists';
  end if;
  update public.inventory_items
    set current_stock = coalesce(current_stock, 0) + p_quantity_delta, updated_at = now()
    where id = p_inventory_item_id and coalesce(current_stock, 0) + p_quantity_delta >= 0;
  if not found then raise exception 'stock cannot become negative'; end if;
  insert into public.stock_movements(inventory_item_id, quantity_delta, movement_type, note, created_by)
    values (p_inventory_item_id, p_quantity_delta, p_movement_type, nullif(btrim(p_note), ''), auth.uid())
    returning * into v_movement;
  return v_movement;
end;
$$;
revoke all on function public.record_stock_movement(uuid,numeric,text,text) from public, anon;
grant execute on function public.record_stock_movement(uuid,numeric,text,text) to authenticated;
