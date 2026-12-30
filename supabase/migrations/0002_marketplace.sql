-- AgriSphere marketplace — 0002
-- Atomic checkout RPC. Validates stock under row locks, inserts the order +
-- line items, decrements stock, and notifies the seller — all in one
-- transaction so oversells are impossible.

create or replace function as_checkout(
  p_buyer_id uuid,
  p_items jsonb,        -- [{ "product_id": uuid, "qty": int }]
  p_shipping text,
  p_method text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid := null;
  v_order_number text;
  v_subtotal bigint := 0;
  v_first_seller uuid := null;
  v_line_count int := 0;
  v_attempt int;
  v_item jsonb;
  v_product_id uuid;
  v_qty int;
  v_price bigint;
  v_stock int;
  v_title text;
  v_unit text;
  v_active boolean;
  v_seller uuid;
  v_buyer_name text;
begin
  -- only the buyer themselves may place the order
  if p_buyer_id is null or p_buyer_id <> auth.uid() then
    raise exception 'Not authorized to place this order';
  end if;
  if p_method not in ('cash', 'bank_transfer', 'card', 'mobile_money') then
    raise exception 'Invalid payment method';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  -- Pass 1: lock every product row, validate, price the order.
  -- All lines must come from a single seller (orders are per-seller).
  for v_item in select * from jsonb_array_elements(p_items) loop
    begin
      v_product_id := (v_item ->> 'product_id')::uuid;
      v_qty := (v_item ->> 'qty')::int;
    exception when others then
      raise exception 'Invalid item in order';
    end;
    if v_qty is null or v_qty < 1 or v_qty > 999 then
      raise exception 'Invalid quantity for an item';
    end if;

    select p.price_kobo, p.stock, p.title, p.unit, p.is_active, p.seller_id
      into v_price, v_stock, v_title, v_unit, v_active, v_seller
      from as_products p
      where p.id = v_product_id
      for update;  -- row lock held until commit: no concurrent oversell

    if not found then
      raise exception 'A product in your order no longer exists';
    end if;
    if not v_active then
      raise exception 'Product "%" is no longer available', v_title;
    end if;
    if v_stock < v_qty then
      raise exception 'Only % left in stock for "%"', v_stock, v_title;
    end if;
    if v_seller = p_buyer_id then
      raise exception 'You cannot buy your own product';
    end if;
    if v_first_seller is null then
      v_first_seller := v_seller;
    elsif v_seller <> v_first_seller then
      raise exception 'All items in one order must come from the same seller';
    end if;

    v_subtotal := v_subtotal + v_price * v_qty;
    v_line_count := v_line_count + 1;
  end loop;

  -- Generate a unique order number, retrying on (very unlikely) collision.
  for v_attempt in 1..5 loop
    v_order_number :=
      'ORD-' || to_char(now(), 'YYYYMMDD') || '-' ||
      lpad(floor(random() * 10000)::text, 4, '0');
    begin
      insert into as_orders(
        order_number, buyer_id, seller_id, subtotal_kobo,
        payment_method, payment_status, shipping_address
      )
      values (
        v_order_number, p_buyer_id, v_first_seller, v_subtotal,
        p_method, 'pending',
        nullif(trim(coalesce(p_shipping, '')), '')
      )
      returning id into v_order_id;
      exit;
    exception when unique_violation then
      v_order_id := null;  -- try a fresh number
    end;
  end loop;
  if v_order_id is null then
    raise exception 'Could not generate an order number, please try again';
  end if;

  -- Pass 2: line items + stock decrement (rows already locked above).
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_qty := (v_item ->> 'qty')::int;

    select p.price_kobo, p.title, p.unit
      into v_price, v_title, v_unit
      from as_products p
      where p.id = v_product_id;

    insert into as_order_items(
      order_id, product_id, title, qty, unit_price_kobo, line_total_kobo
    )
    values (v_order_id, v_product_id, v_title, v_qty, v_price, v_price * v_qty);

    update as_products set stock = stock - v_qty where id = v_product_id;
  end loop;

  -- Notify the seller (atomic with the order itself).
  select full_name into v_buyer_name from as_profiles where id = p_buyer_id;
  perform as_notify_user(
    v_first_seller,
    'order',
    'New order ' || v_order_number,
    coalesce(v_buyer_name, 'A buyer') || ' ordered ' ||
      v_line_count || ' item(s). Open it to confirm.',
    '/orders/' || v_order_id::text
  );

  return v_order_id;
end $$;
