-- Keep the existing recipe/stock implementation, but make an unready sale fail
-- before commit so sales, financial income, and stock cannot diverge.
alter function public.record_sale(uuid, text, numeric, jsonb) rename to record_sale_legacy;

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
  v_result record;
begin
  select * into v_result from public.record_sale_legacy(p_client_token, p_payment_method, p_amount_received, p_items);
  if v_result.stock_status <> 'deducted' then
    raise exception 'insufficient stock or recipe not ready';
  end if;
  return query select v_result.sale_id, v_result.receipt_number, v_result.subtotal, v_result.change_amount, v_result.stock_status, v_result.already_recorded;
end;
$$;

revoke all on function public.record_sale(uuid, text, numeric, jsonb) from public, anon;
grant execute on function public.record_sale(uuid, text, numeric, jsonb) to authenticated;
