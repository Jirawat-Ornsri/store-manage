-- Income & expense management. POS sales are mirrored into financial_transactions by trigger.
create table if not exists public.financial_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 80),
  transaction_type text not null check (transaction_type in ('income','expense')),
  slug text not null unique,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  constraint financial_category_name_type_unique unique (name, transaction_type)
);

create table if not exists public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_type text not null check (transaction_type in ('income','expense')),
  transaction_date date not null default (now() at time zone 'Asia/Bangkok')::date,
  name text not null check (length(btrim(name)) between 1 and 160),
  category_id uuid not null references public.financial_categories(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash','transfer')),
  note text check (note is null or length(note) <= 500),
  source_type text not null default 'manual' check (source_type in ('manual','pos_sale')),
  source_id uuid,
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint financial_pos_source_pair check ((source_type = 'pos_sale' and source_id is not null) or (source_type = 'manual' and source_id is null)),
  constraint financial_amount_scale check (amount = round(amount, 2))
);

create unique index if not exists financial_pos_source_unique on public.financial_transactions(source_type, source_id) where source_type = 'pos_sale';
create index if not exists financial_transactions_date_idx on public.financial_transactions(transaction_date desc, created_at desc);
create index if not exists financial_transactions_type_idx on public.financial_transactions(transaction_type, category_id);

create or replace function public.validate_financial_category_type()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_type text;
begin
  select transaction_type into v_type from public.financial_categories where id = new.category_id;
  if v_type is null or v_type <> new.transaction_type then raise exception 'financial category type does not match transaction type'; end if;
  return new;
end;
$$;
drop trigger if exists financial_transaction_category_validate on public.financial_transactions;
create trigger financial_transaction_category_validate before insert or update on public.financial_transactions for each row execute function public.validate_financial_category_type();

insert into public.financial_categories(name, transaction_type, slug, is_system) values
  ('รายได้จากการขาย', 'income', 'sales', true),
  ('รายได้อื่น ๆ', 'income', 'other-income', true),
  ('รายได้พิเศษ', 'income', 'special-income', true),
  ('ค่าวัตถุดิบ', 'expense', 'ingredients', true),
  ('ค่าบรรจุภัณฑ์', 'expense', 'packaging', true),
  ('ค่าเช่าที่', 'expense', 'rent', true),
  ('ค่าน้ำ', 'expense', 'water', true),
  ('ค่าไฟ', 'expense', 'electricity', true),
  ('ค่าเดินทาง', 'expense', 'travel', true),
  ('ค่าอุปกรณ์', 'expense', 'equipment', true),
  ('ค่าใช้จ่ายอื่น ๆ', 'expense', 'other-expense', true)
on conflict (slug) do nothing;

create or replace function public.sync_sale_to_financial_transaction()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_category uuid;
begin
  select id into v_category from public.financial_categories where slug = 'sales' and transaction_type = 'income';
  if v_category is null then return new; end if;
  insert into public.financial_transactions(transaction_type, transaction_date, name, category_id, amount, payment_method, note, source_type, source_id, created_by)
  values ('income', (new.sold_at at time zone 'Asia/Bangkok')::date, 'ยอดขาย POS ' || new.receipt_number, v_category, new.subtotal, new.payment_method, 'สร้างจาก POS อัตโนมัติ', 'pos_sale', new.id, new.created_by)
  on conflict (source_type, source_id) where source_type = 'pos_sale' do nothing;
  return new;
end;
$$;

drop trigger if exists sales_financial_transaction on public.sales;
create trigger sales_financial_transaction after insert on public.sales for each row execute function public.sync_sale_to_financial_transaction();

-- Backfill historical POS sales once; the source unique index makes this safe to rerun.
insert into public.financial_transactions(transaction_type, transaction_date, name, category_id, amount, payment_method, note, source_type, source_id, created_by)
select 'income', (s.sold_at at time zone 'Asia/Bangkok')::date, 'ยอดขาย POS ' || s.receipt_number, c.id, s.subtotal, s.payment_method, 'สร้างจาก POS อัตโนมัติ', 'pos_sale', s.id, s.created_by
from public.sales s cross join public.financial_categories c
where c.slug = 'sales' and c.transaction_type = 'income'
on conflict (source_type, source_id) where source_type = 'pos_sale' do nothing;

alter table public.financial_categories enable row level security;
alter table public.financial_transactions enable row level security;
revoke all on public.financial_categories, public.financial_transactions from anon, authenticated;
grant select, insert, update, delete on public.financial_categories to authenticated;
grant select, insert, update, delete on public.financial_transactions to authenticated;
drop policy if exists financial_categories_owner_all on public.financial_categories;
create policy financial_categories_owner_all on public.financial_categories for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
drop policy if exists financial_transactions_owner_all on public.financial_transactions;
create policy financial_transactions_owner_all on public.financial_transactions for all to authenticated using (public.is_authorized_user()) with check (public.is_authorized_user());
revoke all on function public.sync_sale_to_financial_transaction() from public, anon, authenticated;
revoke all on function public.validate_financial_category_type() from public, anon, authenticated;
