# Supabase setup and review

The repository contains a migration and a non-destructive seed. Neither has been run against a Supabase project from this workspace.

## Before applying

1. In Supabase Dashboard, open the intended project and copy its project ref from **Project Settings → General**.
2. Compare that ref with the host configured by `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`. The local ref currently resolves to `hfqtilhmccofsxbmllos`. Do not proceed if the Dashboard ref differs; update the local URL only after confirming the intended project.
3. In **Table Editor**, inspect `categories`, `inventory_items`, `products`, `stock_movements`, and `authorized_users` if any exist. Export/back up any existing data and review schema conflicts before applying. The migration creates these tables only if absent and does not drop or rewrite existing rows, but it does change grants, RLS, functions, indexes, and policies for those names.
4. Review `migrations/202611300001_core_inventory_products.sql`. Apply it from the Dashboard SQL Editor in the verified project, or use the Supabase CLI after linking to that exact project and reviewing `supabase db push` output. Never paste a service role or secret key into application/browser code.
5. In **Authentication → Users**, create or identify the owner account. Copy its UUID, then in SQL Editor run this statement with that UUID:

   ```sql
   insert into public.authorized_users(user_id)
   values ('OWNER_AUTH_USER_UUID')
   on conflict (user_id) do nothing;
   ```

   This allowlist is deliberately not self-service. Only project administrators should add accounts.
6. Run `seed.sql` in the same verified project. It inserts the three categories, two confirmed products, and fourteen named inventory items with no unit, stock, minimum stock, or cost. It uses `ON CONFLICT DO NOTHING` and will not overwrite existing records.

## RLS checks

Run in SQL Editor after replacing the UUIDs. SQL Editor's normal `postgres` role bypasses RLS, so each test explicitly assumes the `authenticated` role and JWT subject.

```sql
begin;
set local role authenticated;
set local request.jwt.claim.sub = 'AUTHORIZED_OWNER_UUID';
select public.is_authorized_user() as is_allowed; -- expect true
select count(*) from public.categories;           -- expect seeded categories
rollback;
```

```sql
begin;
set local role authenticated;
set local request.jwt.claim.sub = 'UNAUTHORIZED_AUTH_USER_UUID';
select public.is_authorized_user() as is_allowed; -- expect false
select count(*) from public.categories;           -- expect 0
select public.record_stock_movement(gen_random_uuid(), 1, 'purchase', null); -- expect permission error
rollback;
```

Also check from the signed-in app with an allowlisted owner and a separate authenticated account that is not in `authorized_users`: the owner should see seeded rows; the other account should see none and mutations should fail. Do not grant that test account access. Verify stock behavior with a disposable item after setting its real unit: first opening balance succeeds once, a later purchase increments it, and an outbound movement greater than the balance fails without adding a movement row.

The seed and RLS checks are review/setup instructions only; this workspace has not connected to or modified Supabase.
