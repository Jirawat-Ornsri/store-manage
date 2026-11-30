-- Recipe extensions. Existing recipe_items rows remain valid and are treated as base recipes.
alter table public.recipe_items
  add column if not exists recipe_type text not null default 'base';

alter table public.recipe_items drop constraint if exists recipe_items_recipe_type_check;
alter table public.recipe_items add constraint recipe_items_recipe_type_check check (recipe_type = 'base');

create table if not exists public.product_recipe_settings (
  product_id uuid primary key references public.products(id) on delete cascade,
  required_topping_portions integer not null default 0 check (required_topping_portions >= 0 and required_topping_portions <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.topping_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete restrict,
  portion_grams numeric(14,4) not null default 10 check (portion_grams > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint topping_option_unique_inventory unique (product_id, inventory_item_id)
);

create table if not exists public.packaging_recipe_items (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete restrict,
  quantity numeric(14,4) not null check (quantity > 0),
  unit text not null check (unit in ('kg','g','L','ml','pack','piece')),
  note text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint packaging_recipe_unique_inventory unique (product_id, inventory_item_id)
);

create index if not exists topping_options_product_idx on public.topping_options(product_id);
create index if not exists topping_options_inventory_idx on public.topping_options(inventory_item_id);
create index if not exists packaging_recipe_product_idx on public.packaging_recipe_items(product_id);
create index if not exists packaging_recipe_inventory_idx on public.packaging_recipe_items(inventory_item_id);

create or replace function public.validate_topping_option()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_unit text; v_is_active boolean;
begin
  select unit, is_active into v_unit, v_is_active from public.inventory_items where id = new.inventory_item_id;
  if not found then raise exception 'inventory item not found'; end if;
  if v_unit not in ('g','kg') or not v_is_active then raise exception 'topping inventory must be active and use g or kg'; end if;
  return new;
end;
$$;

drop trigger if exists topping_option_validate on public.topping_options;
create trigger topping_option_validate before insert or update on public.topping_options
for each row execute function public.validate_topping_option();

create or replace function public.validate_packaging_recipe_item()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_unit text; v_is_active boolean;
begin
  select unit, is_active into v_unit, v_is_active from public.inventory_items where id = new.inventory_item_id;
  if not found then raise exception 'inventory item not found'; end if;
  if v_unit is null or not v_is_active then raise exception 'packaging inventory must be active and have a unit'; end if;
  if new.unit <> v_unit then raise exception 'packaging recipe unit must match inventory unit'; end if;
  return new;
end;
$$;

drop trigger if exists packaging_recipe_validate on public.packaging_recipe_items;
create trigger packaging_recipe_validate before insert or update on public.packaging_recipe_items
for each row execute function public.validate_packaging_recipe_item();

alter table public.product_recipe_settings enable row level security;
alter table public.topping_options enable row level security;
alter table public.packaging_recipe_items enable row level security;
revoke all on public.product_recipe_settings, public.topping_options, public.packaging_recipe_items from anon, authenticated;
grant select, insert, update on public.product_recipe_settings to authenticated;
grant select, insert, update, delete on public.topping_options, public.packaging_recipe_items to authenticated;

drop policy if exists product_recipe_settings_owner_all on public.product_recipe_settings;
create policy product_recipe_settings_owner_all on public.product_recipe_settings for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
drop policy if exists topping_options_owner_all on public.topping_options;
create policy topping_options_owner_all on public.topping_options for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
drop policy if exists packaging_recipe_owner_all on public.packaging_recipe_items;
create policy packaging_recipe_owner_all on public.packaging_recipe_items for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());

revoke all on function public.validate_topping_option() from public, anon, authenticated;
revoke all on function public.validate_packaging_recipe_item() from public, anon, authenticated;

-- These are confirmed business rules, not ingredient quantities or stock values.
insert into public.product_recipe_settings(product_id, required_topping_portions)
select p.id, case p.sku when 'SY-S' then 2 when 'SY-L' then 3 end
from public.products p where p.sku in ('SY-S','SY-L')
on conflict (product_id) do nothing;
