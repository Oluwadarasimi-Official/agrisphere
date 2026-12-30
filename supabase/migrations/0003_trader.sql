-- 0003 Trader POS: atomic sale application RPC
-- as_apply_sale applies a full sale (items, batch updates, movements) in one
-- transaction, idempotent on (business_id, idempotency_key), and re-checks
-- batch stock under row locks to prevent oversells.

create or replace function as_apply_sale(
  p_business_id uuid,
  p_idempotency_key text,
  p_sale_number text,
  p_customer_id uuid,
  p_customer_name text,
  p_gross_kobo bigint,
  p_discount_kobo bigint,
  p_net_kobo bigint,
  p_amount_paid_kobo bigint,
  p_payment_status text,
  p_payment_method text,
  p_notes text,
  p_created_by uuid,
  p_items jsonb,        -- [{item_id, qty, unit_price_kobo, unit_cost_kobo, line_total_kobo, line_cost_kobo, fifo_allocations}]
  p_batch_updates jsonb, -- [{batch_id, new_remaining_qty, new_remaining_cost_kobo}]
  p_movements jsonb     -- [{item_id, batch_id, qty, note}]
) returns uuid
language plpgsql
security definer
as $$
declare
  v_sale_id uuid;
  v_upd jsonb;
  v_item jsonb;
  v_mov jsonb;
  v_batch record;
  v_allocated numeric;
  v_eps constant numeric := 0.0000001;
begin
  if p_payment_status not in ('paid','partial','unpaid','credit') then
    raise exception 'Invalid payment status: %', p_payment_status;
  end if;

  -- (a) idempotency: return the existing sale when the key was already used
  select id into v_sale_id from as_sales
  where business_id = p_business_id and idempotency_key = p_idempotency_key;
  if v_sale_id is not null then
    return v_sale_id;
  end if;

  -- (b) lock every touched batch and re-check stock (oversell protection)
  for v_upd in select * from jsonb_array_elements(p_batch_updates)
  loop
    select id, business_id, remaining_qty
      into v_batch
      from as_inventory_batches
     where id = (v_upd ->> 'batch_id')::uuid
     for update;
    if v_batch.id is null then
      raise exception 'Inventory batch % not found', v_upd ->> 'batch_id';
    end if;
    if v_batch.business_id <> p_business_id then
      raise exception 'Inventory batch % belongs to another business', v_upd ->> 'batch_id';
    end if;
    v_allocated := v_batch.remaining_qty - (v_upd ->> 'new_remaining_qty')::numeric;
    if v_allocated < 0 then
      raise exception 'Invalid batch update: new remaining exceeds current stock for batch %', v_upd ->> 'batch_id';
    end if;
    if v_batch.remaining_qty + v_eps < v_allocated then
      raise exception 'Insufficient stock: batch % would oversell', v_upd ->> 'batch_id';
    end if;
  end loop;

  -- (c) insert the sale
  insert into as_sales (
    business_id, sale_number, idempotency_key, customer_id, customer_name,
    gross_kobo, discount_kobo, net_kobo, amount_paid_kobo,
    payment_status, payment_method, notes, created_by
  ) values (
    p_business_id, p_sale_number, p_idempotency_key, p_customer_id, p_customer_name,
    p_gross_kobo, p_discount_kobo, p_net_kobo, p_amount_paid_kobo,
    p_payment_status, p_payment_method, p_notes, p_created_by
  )
  returning id into v_sale_id;

  -- sale lines
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    insert into as_sale_items (
      sale_id, item_id, qty, unit_price_kobo, unit_cost_kobo,
      line_total_kobo, line_cost_kobo, fifo_allocations
    ) values (
      v_sale_id,
      (v_item ->> 'item_id')::uuid,
      (v_item ->> 'qty')::numeric,
      (v_item ->> 'unit_price_kobo')::bigint,
      (v_item ->> 'unit_cost_kobo')::bigint,
      (v_item ->> 'line_total_kobo')::bigint,
      (v_item ->> 'line_cost_kobo')::bigint,
      coalesce(v_item -> 'fifo_allocations', '[]'::jsonb)
    );
  end loop;

  -- batch updates
  for v_upd in select * from jsonb_array_elements(p_batch_updates)
  loop
    update as_inventory_batches
       set remaining_qty = (v_upd ->> 'new_remaining_qty')::numeric,
           remaining_cost_kobo = (v_upd ->> 'new_remaining_cost_kobo')::bigint
     where id = (v_upd ->> 'batch_id')::uuid;
  end loop;

  -- stock movements (signed qty: negative = stock out)
  for v_mov in select * from jsonb_array_elements(p_movements)
  loop
    insert into as_stock_movements (
      business_id, item_id, batch_id, type, qty,
      reference_type, reference_id, note, created_by
    ) values (
      p_business_id,
      (v_mov ->> 'item_id')::uuid,
      nullif(v_mov ->> 'batch_id', '')::uuid,
      'sale',
      (v_mov ->> 'qty')::numeric,
      'sale',
      v_sale_id,
      coalesce(v_mov ->> 'note', p_sale_number),
      p_created_by
    );
  end loop;

  return v_sale_id;
end;
$$;

-- Server API routes call this as the signed-in user; it is SECURITY DEFINER so
-- RLS on the underlying tables stays enforced everywhere else. Membership is
-- checked in the route before the call.
grant execute on function as_apply_sale(
  uuid, text, text, uuid, text,
  bigint, bigint, bigint, bigint,
  text, text, text, uuid,
  jsonb, jsonb, jsonb
) to authenticated;
