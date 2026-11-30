-- Recipe definitions only. This migration does not create recipe data or change stock.
create table if not exists public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete restrict,
  quantity numeric(14,4) not null check (quantity > 0),
  unit text not null check (unit in ('kg','g','L','ml','pack','piece')),
  is_optional boolean not null default false,
  note text check (note is null or length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recipe_item_unique_ingredient unique (product_id, inventory_item_id)
);

create index if not exists recipe_items_product_idx on public.recipe_items(product_id);
create index if not exists recipe_items_inventory_idx on public.recipe_items(inventory_item_id);

create or replace function public.validate_recipe_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_unit text;
  v_is_active boolean;
begin
  select unit, is_active into v_unit, v_is_active
  from public.inventory_items
  where id = new.inventory_item_id;

  if not found then raise exception 'inventory item not found'; end if;
  if v_unit is null or not v_is_active then raise exception 'inventory item must be active and have a unit'; end if;
  if new.unit <> v_unit then raise exception 'recipe unit must match inventory unit'; end if;
  return new;
end;
$$;

drop trigger if exists recipe_item_validate on public.recipe_items;
create trigger recipe_item_validate
before insert or update on public.recipe_items
for each row execute function public.validate_recipe_item();

alter table public.recipe_items enable row level security;
revoke all on public.recipe_items from anon, authenticated;
grant select, insert, update, delete on public.recipe_items to authenticated;

drop policy if exists recipe_items_owner_all on public.recipe_items;
create policy recipe_items_owner_all
on public.recipe_items
for all to authenticated
using (public.is_authorized_user())
with check (public.is_authorized_user());

revoke all on function public.validate_recipe_item() from public, anon, authenticated;
