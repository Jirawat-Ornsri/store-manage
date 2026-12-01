-- Favorite topping presets for the existing POS. This is configuration, not sale data.
create table if not exists public.pos_favorite_sets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  toppings jsonb not null check (jsonb_typeof(toppings) = 'array'),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pos_favorite_sets_name_owner_unique unique (created_by, name)
);

alter table public.pos_favorite_sets enable row level security;
revoke all on public.pos_favorite_sets from anon, authenticated;
grant select, insert, update, delete on public.pos_favorite_sets to authenticated;

drop policy if exists pos_favorite_sets_owner_all on public.pos_favorite_sets;
create policy pos_favorite_sets_owner_all on public.pos_favorite_sets
  for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());

create or replace function public.touch_pos_favorite_set()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists pos_favorite_sets_touch on public.pos_favorite_sets;
create trigger pos_favorite_sets_touch before update on public.pos_favorite_sets
for each row execute function public.touch_pos_favorite_set();

revoke all on function public.touch_pos_favorite_set() from public, anon, authenticated;
