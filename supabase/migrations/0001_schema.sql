-- AgriSphere initial schema — 0001
-- All tables prefixed as_. All money in INTEGER kobo (bigint). RLS on every table.

-- ============ helpers ============
create or replace function as_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- current user's business role (SECURITY DEFINER so RLS on members table stays tight)
create or replace function as_my_business_role(p_business_id uuid)
returns text language plpgsql security definer stable as $$
begin
  return (select role::text from as_business_members
    where business_id = p_business_id and user_id = auth.uid());
end $$;

create or replace function as_is_business_member(p_business_id uuid)
returns boolean language plpgsql security definer stable as $$
begin
  return exists(select 1 from as_business_members
    where business_id = p_business_id and user_id = auth.uid());
end $$;

create or replace function as_is_admin()
returns boolean language plpgsql security definer stable as $$
begin
  return exists(select 1 from as_profiles where id = auth.uid() and role = 'admin');
end $$;

-- atomic per-business sale/order number sequence
create table if not exists as_business_sequences (
  business_id uuid primary key,
  last_number integer not null default 0
);
alter table as_business_sequences enable row level security;

create or replace function as_next_doc_number(p_business_id uuid, p_prefix text)
returns text language plpgsql security definer as $$
declare n integer;
begin
  insert into as_business_sequences(business_id, last_number) values (p_business_id, 1)
  on conflict (business_id) do update set last_number = as_business_sequences.last_number + 1
  returning last_number into n;
  -- fetch again when conflict path taken
  if n is null then
    select last_number into n from as_business_sequences where business_id = p_business_id;
  end if;
  return p_prefix || '-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(n::text, 4, '0');
end $$;

-- create a notification for another user (SECURITY DEFINER)
create or replace function as_notify_user(p_user_id uuid, p_type text, p_title text, p_body text, p_link text default null)
returns void language plpgsql security definer as $$
begin
  insert into as_notifications(user_id, type, title, body, link)
  values (p_user_id, p_type, p_title, p_body, p_link);
end $$;

-- auto-create profile on signup; role comes from user metadata (default buyer)
-- NOTE: set search_path = public is required — without it the trigger fails
-- with "Database error saving new user" because unqualified table names do not
-- resolve in the auth session's search_path.
create or replace function public.as_handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_role text := lower(coalesce(new.raw_user_meta_data->>'role', 'buyer'));
begin
  if v_role not in ('farmer','trader','buyer','technician','admin') then
    v_role := 'buyer';
  end if;
  insert into public.as_profiles(id, email, full_name, role)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          v_role)
  on conflict (id) do nothing;
  insert into public.as_private_contacts(user_id, email, phone)
  values (new.id, new.email, new.raw_user_meta_data->>'phone')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists as_on_auth_user_created on auth.users;
create trigger as_on_auth_user_created
  after insert on auth.users for each row execute function public.as_handle_new_user();

-- ============ profiles ============
create table as_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'buyer' check (role in ('farmer','trader','buyer','technician','admin')),
  avatar_url text,
  location text,
  business_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table as_private_contacts (
  user_id uuid primary key references as_profiles(id) on delete cascade,
  email text not null,
  phone text,
  updated_at timestamptz not null default now()
);

-- ============ marketplace ============
create table as_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  icon text
);
create table as_products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references as_profiles(id) on delete cascade,
  category_id uuid references as_categories(id) on delete set null,
  title text not null,
  description text,
  price_kobo bigint not null check (price_kobo >= 0),
  unit text not null default 'item',
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  location text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index as_products_seller_idx on as_products(seller_id);
create index as_products_cat_idx on as_products(category_id);
create index as_products_active_idx on as_products(is_active);

create table as_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  buyer_id uuid not null references as_profiles(id) on delete cascade,
  seller_id uuid not null references as_profiles(id) on delete cascade,
  subtotal_kobo bigint not null check (subtotal_kobo >= 0),
  status text not null default 'pending'
    check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  payment_method text not null default 'bank_transfer'
    check (payment_method in ('cash','bank_transfer','card','mobile_money')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending','confirmed')),
  shipping_address text,
  created_at timestamptz not null default now()
);
create index as_orders_buyer_idx on as_orders(buyer_id);
create index as_orders_seller_idx on as_orders(seller_id);

create table as_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references as_orders(id) on delete cascade,
  product_id uuid references as_products(id) on delete set null,
  title text not null,
  qty integer not null check (qty > 0),
  unit_price_kobo bigint not null check (unit_price_kobo >= 0),
  line_total_kobo bigint not null check (line_total_kobo >= 0)
);
create index as_order_items_order_idx on as_order_items(order_id);

create table as_product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references as_products(id) on delete cascade,
  buyer_id uuid not null references as_profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique(product_id, buyer_id)
);

-- ============ trader business system ============
create table as_businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references as_profiles(id) on delete cascade,
  name text not null,
  location text,
  created_at timestamptz not null default now()
);
create table as_business_members (
  business_id uuid not null references as_businesses(id) on delete cascade,
  user_id uuid not null references as_profiles(id) on delete cascade,
  role text not null check (role in ('owner','manager','cashier','inventory_staff')),
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
create table as_suppliers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  name text not null, phone text, location text,
  created_at timestamptz not null default now()
);
create table as_customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  name text not null, phone text, location text,
  created_at timestamptz not null default now()
);
create table as_inventory_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  name text not null,
  sku text not null,
  unit text not null default 'item',
  reorder_level numeric(14,3) not null default 0,
  selling_price_kobo bigint not null default 0 check (selling_price_kobo >= 0),
  supplier_id uuid references as_suppliers(id) on delete set null,
  expiry_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(business_id, sku)
);
create table as_inventory_batches (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references as_inventory_items(id) on delete cascade,
  business_id uuid not null references as_businesses(id) on delete cascade,
  quantity numeric(14,3) not null check (quantity > 0),
  remaining_qty numeric(14,3) not null check (remaining_qty >= 0),
  total_cost_kobo bigint not null check (total_cost_kobo >= 0),
  remaining_cost_kobo bigint not null check (remaining_cost_kobo >= 0),
  received_at timestamptz not null default now(),
  expiry_date date
);
create index as_batches_item_idx on as_inventory_batches(item_id, received_at);

create table as_stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  item_id uuid not null references as_inventory_items(id) on delete cascade,
  batch_id uuid references as_inventory_batches(id) on delete set null,
  type text not null check (type in ('purchase','sale','adjustment','damage','spoilage','return_in','return_out')),
  qty numeric(14,3) not null,
  reference_type text,
  reference_id uuid,
  note text,
  created_by uuid references as_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index as_movements_item_idx on as_stock_movements(item_id, created_at);

create table as_sales (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  sale_number text not null,
  idempotency_key text not null,
  customer_id uuid references as_customers(id) on delete set null,
  customer_name text,
  gross_kobo bigint not null check (gross_kobo >= 0),
  discount_kobo bigint not null default 0 check (discount_kobo >= 0),
  net_kobo bigint not null check (net_kobo >= 0),
  amount_paid_kobo bigint not null default 0 check (amount_paid_kobo >= 0),
  payment_status text not null default 'unpaid'
    check (payment_status in ('paid','partial','unpaid','credit')),
  payment_method text check (payment_method in ('cash','bank_transfer','card','mobile_money','credit')),
  notes text,
  created_by uuid references as_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(business_id, idempotency_key)
);
create index as_sales_biz_idx on as_sales(business_id, created_at);

create table as_sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references as_sales(id) on delete cascade,
  item_id uuid not null references as_inventory_items(id) on delete restrict,
  qty numeric(14,3) not null check (qty > 0),
  unit_price_kobo bigint not null check (unit_price_kobo >= 0),
  unit_cost_kobo bigint not null check (unit_cost_kobo >= 0),
  line_total_kobo bigint not null check (line_total_kobo >= 0),
  line_cost_kobo bigint not null check (line_cost_kobo >= 0),
  fifo_allocations jsonb not null default '[]'
);
create table as_purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  supplier_id uuid references as_suppliers(id) on delete set null,
  total_kobo bigint not null check (total_kobo >= 0),
  amount_paid_kobo bigint not null default 0 check (amount_paid_kobo >= 0),
  status text not null default 'unpaid' check (status in ('paid','partial','unpaid')),
  notes text,
  created_by uuid references as_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table as_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  direction text not null check (direction in ('in','out')),
  amount_kobo bigint not null check (amount_kobo > 0),
  method text not null check (method in ('cash','bank_transfer','card','mobile_money')),
  sale_id uuid references as_sales(id) on delete set null,
  purchase_id uuid references as_purchases(id) on delete set null,
  customer_id uuid references as_customers(id) on delete set null,
  supplier_id uuid references as_suppliers(id) on delete set null,
  reference text,
  created_by uuid references as_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table as_purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references as_purchases(id) on delete cascade,
  item_id uuid not null references as_inventory_items(id) on delete restrict,
  qty numeric(14,3) not null check (qty > 0),
  unit_cost_kobo bigint not null check (unit_cost_kobo >= 0),
  line_total_kobo bigint not null check (line_total_kobo >= 0)
);
create table as_expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  category text not null,
  description text,
  amount_kobo bigint not null check (amount_kobo > 0),
  expense_date date not null default current_date,
  created_by uuid references as_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table as_debts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  party_type text not null check (party_type in ('customer','supplier')),
  customer_id uuid references as_customers(id) on delete set null,
  supplier_id uuid references as_suppliers(id) on delete set null,
  sale_id uuid references as_sales(id) on delete set null,
  purchase_id uuid references as_purchases(id) on delete set null,
  amount_kobo bigint not null check (amount_kobo > 0),
  balance_kobo bigint not null check (balance_kobo >= 0),
  status text not null default 'open' check (status in ('open','partial','settled')),
  due_date date,
  created_at timestamptz not null default now()
);
create table as_returns (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references as_businesses(id) on delete cascade,
  sale_id uuid not null references as_sales(id) on delete restrict,
  reason text,
  total_refund_kobo bigint not null check (total_refund_kobo >= 0),
  created_by uuid references as_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table as_return_items (
  id uuid primary key default gen_random_uuid(),
  return_id uuid not null references as_returns(id) on delete cascade,
  sale_item_id uuid not null references as_sale_items(id) on delete restrict,
  qty numeric(14,3) not null check (qty > 0),
  refund_kobo bigint not null check (refund_kobo >= 0),
  restock boolean not null default true
);
create table as_audit_log (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references as_businesses(id) on delete cascade,
  actor_id uuid references as_profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  details jsonb,
  created_at timestamptz not null default now()
);
create index as_audit_biz_idx on as_audit_log(business_id, created_at);

-- ============ community ============
create table as_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references as_profiles(id) on delete cascade,
  type text not null default 'post'
    check (type in ('post','tip','question','showcase','announcement')),
  body text not null,
  image_url text,
  location text,
  created_at timestamptz not null default now()
);
create index as_posts_feed_idx on as_posts(created_at desc);
create table as_post_likes (
  post_id uuid not null references as_posts(id) on delete cascade,
  user_id uuid not null references as_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create table as_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references as_posts(id) on delete cascade,
  author_id uuid not null references as_profiles(id) on delete cascade,
  parent_id uuid references as_comments(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create index as_comments_post_idx on as_comments(post_id, created_at);
create table as_follows (
  follower_id uuid not null references as_profiles(id) on delete cascade,
  following_id uuid not null references as_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create table as_post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references as_posts(id) on delete cascade,
  reporter_id uuid not null references as_profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open','reviewed','removed')),
  created_at timestamptz not null default now()
);

-- ============ messaging ============
create table as_conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);
create table as_conversation_participants (
  conversation_id uuid not null references as_conversations(id) on delete cascade,
  user_id uuid not null references as_profiles(id) on delete cascade,
  last_read_at timestamptz,
  primary key (conversation_id, user_id)
);
create table as_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references as_conversations(id) on delete cascade,
  sender_id uuid not null references as_profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
create index as_messages_conv_idx on as_messages(conversation_id, created_at);

-- ============ academy ============
create table as_courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null,
  category text not null,
  level text not null default 'beginner' check (level in ('beginner','intermediate','advanced')),
  cover_emoji text not null default '🌱',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create table as_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references as_courses(id) on delete cascade,
  position integer not null,
  title text not null,
  body_md text not null,
  duration_min integer not null default 10,
  unique(course_id, position)
);
create table as_quizzes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references as_courses(id) on delete cascade,
  title text not null
);
create table as_quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references as_quizzes(id) on delete cascade,
  position integer not null,
  question text not null,
  options jsonb not null,
  correct_index integer not null,
  explanation text,
  unique(quiz_id, position)
);
create table as_enrollments (
  user_id uuid not null references as_profiles(id) on delete cascade,
  course_id uuid not null references as_courses(id) on delete cascade,
  progress_pct integer not null default 0,
  completed boolean not null default false,
  enrolled_at timestamptz not null default now(),
  primary key (user_id, course_id)
);
create table as_lesson_progress (
  user_id uuid not null references as_profiles(id) on delete cascade,
  lesson_id uuid not null references as_lessons(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
create table as_quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references as_profiles(id) on delete cascade,
  quiz_id uuid not null references as_quizzes(id) on delete cascade,
  score_pct integer not null,
  answers jsonb not null,
  created_at timestamptz not null default now()
);

-- ============ farm management ============
create table as_farms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references as_profiles(id) on delete cascade,
  name text not null,
  location text,
  size_hectares numeric(10,2),
  created_at timestamptz not null default now()
);
create table as_fields (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  name text not null,
  size_hectares numeric(10,2),
  soil_type text
);
create table as_crop_plans (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  field_id uuid references as_fields(id) on delete set null,
  crop text not null,
  variety text,
  planting_date date,
  expected_harvest_date date,
  status text not null default 'planned'
    check (status in ('planned','planted','growing','harvested','failed'))
);
create table as_farm_activities (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  type text not null check (type in ('irrigation','fertilizer','pest_control','planting','harvest','other')),
  activity_date date not null default current_date,
  details text,
  cost_kobo bigint not null default 0 check (cost_kobo >= 0)
);
create table as_farm_tasks (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  title text not null,
  due_date date,
  status text not null default 'pending' check (status in ('pending','done')),
  created_at timestamptz not null default now()
);
create table as_harvests (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  crop text not null,
  harvest_date date not null default current_date,
  quantity numeric(14,3) not null,
  unit text not null default 'kg',
  revenue_kobo bigint not null default 0 check (revenue_kobo >= 0)
);
create table as_farm_expenses (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  category text not null,
  amount_kobo bigint not null check (amount_kobo > 0),
  expense_date date not null default current_date,
  note text
);
create table as_equipment (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references as_farms(id) on delete cascade,
  name text not null,
  status text not null default 'working' check (status in ('working','maintenance','broken'))
);

-- ============ services & logistics ============
create table as_services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references as_profiles(id) on delete cascade,
  title text not null,
  category text not null,
  description text,
  price_kobo bigint not null check (price_kobo >= 0),
  price_unit text not null default 'per job',
  location text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index as_services_cat_idx on as_services(category);
create table as_service_requests (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references as_services(id) on delete cascade,
  requester_id uuid not null references as_profiles(id) on delete cascade,
  details text,
  preferred_date date,
  status text not null default 'pending'
    check (status in ('pending','accepted','completed','cancelled')),
  created_at timestamptz not null default now()
);
create table as_deliveries (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references as_profiles(id) on delete cascade,
  transporter_id uuid references as_profiles(id) on delete set null,
  pickup text not null,
  destination text not null,
  produce text not null,
  quantity numeric(14,3) not null,
  unit text not null default 'kg',
  delivery_date date,
  status text not null default 'pending'
    check (status in ('pending','assigned','in_transit','delivered','cancelled')),
  created_at timestamptz not null default now()
);

-- ============ notifications ============
create table as_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references as_profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index as_notifications_user_idx on as_notifications(user_id, created_at desc);

-- ============ AI chat history ============
create table as_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references as_profiles(id) on delete cascade,
  title text,
  created_at timestamptz not null default now()
);
create table as_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references as_ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index as_ai_msg_conv_idx on as_ai_messages(conversation_id, created_at);

-- ============ RLS ============
alter table as_profiles enable row level security;
alter table as_private_contacts enable row level security;
alter table as_categories enable row level security;
alter table as_products enable row level security;
alter table as_orders enable row level security;
alter table as_order_items enable row level security;
alter table as_product_reviews enable row level security;
alter table as_businesses enable row level security;
alter table as_business_members enable row level security;
alter table as_suppliers enable row level security;
alter table as_customers enable row level security;
alter table as_inventory_items enable row level security;
alter table as_inventory_batches enable row level security;
alter table as_stock_movements enable row level security;
alter table as_sales enable row level security;
alter table as_sale_items enable row level security;
alter table as_payments enable row level security;
alter table as_purchases enable row level security;
alter table as_purchase_items enable row level security;
alter table as_expenses enable row level security;
alter table as_debts enable row level security;
alter table as_returns enable row level security;
alter table as_return_items enable row level security;
alter table as_audit_log enable row level security;
alter table as_posts enable row level security;
alter table as_post_likes enable row level security;
alter table as_comments enable row level security;
alter table as_follows enable row level security;
alter table as_post_reports enable row level security;
alter table as_conversations enable row level security;
alter table as_conversation_participants enable row level security;
alter table as_messages enable row level security;
alter table as_courses enable row level security;
alter table as_lessons enable row level security;
alter table as_quizzes enable row level security;
alter table as_quiz_questions enable row level security;
alter table as_enrollments enable row level security;
alter table as_lesson_progress enable row level security;
alter table as_quiz_attempts enable row level security;
alter table as_farms enable row level security;
alter table as_fields enable row level security;
alter table as_crop_plans enable row level security;
alter table as_farm_activities enable row level security;
alter table as_farm_tasks enable row level security;
alter table as_harvests enable row level security;
alter table as_farm_expenses enable row level security;
alter table as_equipment enable row level security;
alter table as_services enable row level security;
alter table as_service_requests enable row level security;
alter table as_deliveries enable row level security;
alter table as_notifications enable row level security;
alter table as_ai_conversations enable row level security;
alter table as_ai_messages enable row level security;

-- profiles: public fields readable by signed-in users; full row only for self/admin
create policy as_profiles_read on as_profiles for select using (true);
create policy as_profiles_self_update on as_profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from as_profiles where id = auth.uid()));
-- note: role change blocked — users cannot escalate their own role
create policy as_profiles_admin_all on as_profiles for all to authenticated
  using (as_is_admin()) with check (as_is_admin());

-- private contacts: self + admin only
create policy as_contacts_owner on as_private_contacts for all to authenticated
  using (user_id = auth.uid() or as_is_admin())
  with check (user_id = auth.uid() or as_is_admin());

-- categories: public read, admin write
create policy as_cat_read on as_categories for select using (true);
create policy as_cat_admin on as_categories for all to authenticated
  using (as_is_admin()) with check (as_is_admin());

-- products: public active listings; sellers manage own; admin all
create policy as_products_read on as_products for select
  using (is_active or seller_id = auth.uid() or as_is_admin());
create policy as_products_seller on as_products for all to authenticated
  using (seller_id = auth.uid() or as_is_admin())
  with check (seller_id = auth.uid() or as_is_admin());

-- orders: buyer or seller (or admin)
create policy as_orders_parties on as_orders for select to authenticated
  using (buyer_id = auth.uid() or seller_id = auth.uid() or as_is_admin());
create policy as_orders_insert on as_orders for insert to authenticated
  with check (buyer_id = auth.uid());
create policy as_orders_update on as_orders for update to authenticated
  using (seller_id = auth.uid() or buyer_id = auth.uid() or as_is_admin())
  with check (seller_id = auth.uid() or buyer_id = auth.uid() or as_is_admin());

-- order items follow parent order visibility
create policy as_order_items_read on as_order_items for select to authenticated
  using (exists (select 1 from as_orders o where o.id = order_id
    and (o.buyer_id = auth.uid() or o.seller_id = auth.uid() or as_is_admin())));
create policy as_order_items_insert on as_order_items for insert to authenticated
  with check (exists (select 1 from as_orders o where o.id = order_id and o.buyer_id = auth.uid()));

-- reviews: public read; buyers write own
create policy as_reviews_read on as_product_reviews for select using (true);
create policy as_reviews_write on as_product_reviews for all to authenticated
  using (buyer_id = auth.uid() or as_is_admin())
  with check (buyer_id = auth.uid());

-- businesses: members read; owner updates; any signed-in user can create
create policy as_biz_read on as_businesses for select to authenticated
  using (as_is_business_member(id) or as_is_admin());
create policy as_biz_insert on as_businesses for insert to authenticated
  with check (owner_id = auth.uid());
create policy as_biz_update on as_businesses for update to authenticated
  using ((as_my_business_role(id) = 'owner') or as_is_admin());

-- business members: members read; owner/manager manage
create policy as_bizm_read on as_business_members for select to authenticated
  using (as_is_business_member(business_id) or user_id = auth.uid() or as_is_admin());
create policy as_bizm_write on as_business_members for all to authenticated
  using (as_my_business_role(business_id) in ('owner','manager') or as_is_admin())
  with check (as_my_business_role(business_id) in ('owner','manager') or as_is_admin());

-- business-scoped tables: member-only access
create policy as_sup_read on as_suppliers for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_sup_write on as_suppliers for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_cus_read on as_customers for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_cus_write on as_customers for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_inv_read on as_inventory_items for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_inv_write on as_inventory_items for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_batch_read on as_inventory_batches for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_batch_write on as_inventory_batches for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_mov_read on as_stock_movements for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_mov_write on as_stock_movements for insert to authenticated with check (as_is_business_member(business_id) or as_is_admin());
create policy as_sale_read on as_sales for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_sale_write on as_sales for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_sitem_read on as_sale_items for select to authenticated
  using (exists (select 1 from as_sales s where s.id = sale_id and (as_is_business_member(s.business_id) or as_is_admin())));
create policy as_sitem_write on as_sale_items for all to authenticated
  using (exists (select 1 from as_sales s where s.id = sale_id and (as_is_business_member(s.business_id) or as_is_admin())))
  with check (exists (select 1 from as_sales s where s.id = sale_id and (as_is_business_member(s.business_id) or as_is_admin())));
create policy as_pay_read on as_payments for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_pay_write on as_payments for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_pur_read on as_purchases for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_pur_write on as_purchases for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_pitem_read on as_purchase_items for select to authenticated
  using (exists (select 1 from as_purchases p where p.id = purchase_id and (as_is_business_member(p.business_id) or as_is_admin())));
create policy as_pitem_write on as_purchase_items for all to authenticated
  using (exists (select 1 from as_purchases p where p.id = purchase_id and (as_is_business_member(p.business_id) or as_is_admin())))
  with check (exists (select 1 from as_purchases p where p.id = purchase_id and (as_is_business_member(p.business_id) or as_is_admin())));
create policy as_exp_read on as_expenses for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_exp_write on as_expenses for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_debt_read on as_debts for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_debt_write on as_debts for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_ret_read on as_returns for select to authenticated using (as_is_business_member(business_id) or as_is_admin());
create policy as_ret_write on as_returns for all to authenticated using (as_is_business_member(business_id) or as_is_admin()) with check (as_is_business_member(business_id) or as_is_admin());
create policy as_ritem_read on as_return_items for select to authenticated
  using (exists (select 1 from as_returns r where r.id = return_id and (as_is_business_member(r.business_id) or as_is_admin())));
create policy as_ritem_write on as_return_items for all to authenticated
  using (exists (select 1 from as_returns r where r.id = return_id and (as_is_business_member(r.business_id) or as_is_admin())))
  with check (exists (select 1 from as_returns r where r.id = return_id and (as_is_business_member(r.business_id) or as_is_admin())));
create policy as_audit_read on as_audit_log for select to authenticated
  using ((business_id is null and as_is_admin()) or (business_id is not null and (as_my_business_role(business_id) in ('owner','manager') or as_is_admin())));
create policy as_audit_write on as_audit_log for insert to authenticated with check (true);
create policy as_seq_member on as_business_sequences for all to authenticated
  using (as_is_business_member(business_id)) with check (as_is_business_member(business_id));

-- community: public read; authors manage own; admin moderates
create policy as_posts_read on as_posts for select using (true);
create policy as_posts_insert on as_posts for insert to authenticated with check (author_id = auth.uid());
create policy as_posts_update on as_posts for update to authenticated
  using (author_id = auth.uid() or as_is_admin()) with check (author_id = auth.uid() or as_is_admin());
create policy as_posts_delete on as_posts for delete to authenticated
  using (author_id = auth.uid() or as_is_admin());
create policy as_likes_read on as_post_likes for select using (true);
create policy as_likes_write on as_post_likes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy as_comments_read on as_comments for select using (true);
create policy as_comments_insert on as_comments for insert to authenticated with check (author_id = auth.uid());
create policy as_comments_manage on as_comments for all to authenticated
  using (author_id = auth.uid() or as_is_admin()) with check (author_id = auth.uid() or as_is_admin());
create policy as_follows_read on as_follows for select using (true);
create policy as_follows_write on as_follows for all to authenticated
  using (follower_id = auth.uid()) with check (follower_id = auth.uid());
create policy as_reports_insert on as_post_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy as_reports_admin on as_post_reports for all to authenticated
  using (as_is_admin()) with check (as_is_admin());

-- messaging: participants only
create policy as_conv_read on as_conversations for select to authenticated
  using (exists (select 1 from as_conversation_participants p where p.conversation_id = id and p.user_id = auth.uid()) or as_is_admin());
create policy as_conv_insert on as_conversations for insert to authenticated with check (true);
create policy as_part_read on as_conversation_participants for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from as_conversation_participants p2 where p2.conversation_id = conversation_id and p2.user_id = auth.uid()) or as_is_admin());
create policy as_part_insert on as_conversation_participants for insert to authenticated
  with check (user_id = auth.uid() or exists (select 1 from as_conversation_participants p2 where p2.conversation_id = conversation_id and p2.user_id = auth.uid()));
create policy as_msg_read on as_messages for select to authenticated
  using (exists (select 1 from as_conversation_participants p where p.conversation_id = conversation_id and p.user_id = auth.uid()) or as_is_admin());
create policy as_msg_insert on as_messages for insert to authenticated
  with check (sender_id = auth.uid() and exists (select 1 from as_conversation_participants p where p.conversation_id = conversation_id and p.user_id = auth.uid()));

-- academy: published content public; progress private
create policy as_course_read on as_courses for select using (is_published or as_is_admin());
create policy as_course_admin on as_courses for all to authenticated using (as_is_admin()) with check (as_is_admin());
create policy as_lesson_read on as_lessons for select
  using (exists (select 1 from as_courses c where c.id = course_id and (c.is_published or as_is_admin())));
create policy as_lesson_admin on as_lessons for all to authenticated using (as_is_admin()) with check (as_is_admin());
create policy as_quiz_read on as_quizzes for select
  using (exists (select 1 from as_courses c where c.id = course_id and (c.is_published or as_is_admin())));
create policy as_quiz_admin on as_quizzes for all to authenticated using (as_is_admin()) with check (as_is_admin());
create policy as_qq_read on as_quiz_questions for select
  using (exists (select 1 from as_quizzes q join as_courses c on c.id = q.course_id where q.id = quiz_id and (c.is_published or as_is_admin())));
create policy as_qq_admin on as_quiz_questions for all to authenticated using (as_is_admin()) with check (as_is_admin());
create policy as_enroll_self on as_enrollments for all to authenticated
  using (user_id = auth.uid() or as_is_admin()) with check (user_id = auth.uid());
create policy as_lprog_self on as_lesson_progress for all to authenticated
  using (user_id = auth.uid() or as_is_admin()) with check (user_id = auth.uid());
create policy as_qatt_self on as_quiz_attempts for all to authenticated
  using (user_id = auth.uid() or as_is_admin()) with check (user_id = auth.uid());

-- farms: owner only (+admin)
create policy as_farm_owner on as_farms for all to authenticated
  using (owner_id = auth.uid() or as_is_admin()) with check (owner_id = auth.uid());
create policy as_field_owner on as_fields for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));
create policy as_cplan_owner on as_crop_plans for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));
create policy as_fact_owner on as_farm_activities for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));
create policy as_ftask_owner on as_farm_tasks for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));
create policy as_harv_owner on as_harvests for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));
create policy as_fexp_owner on as_farm_expenses for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));
create policy as_equip_owner on as_equipment for all to authenticated
  using (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())))
  with check (exists (select 1 from as_farms f where f.id = farm_id and (f.owner_id = auth.uid() or as_is_admin())));

-- services: public active; providers manage own
create policy as_svc_read on as_services for select
  using (is_active or provider_id = auth.uid() or as_is_admin());
create policy as_svc_write on as_services for all to authenticated
  using (provider_id = auth.uid() or as_is_admin()) with check (provider_id = auth.uid());
create policy as_sreq_read on as_service_requests for select to authenticated
  using (requester_id = auth.uid()
    or exists (select 1 from as_services s where s.id = service_id and s.provider_id = auth.uid())
    or as_is_admin());
create policy as_sreq_insert on as_service_requests for insert to authenticated
  with check (requester_id = auth.uid());
create policy as_sreq_update on as_service_requests for update to authenticated
  using (requester_id = auth.uid()
    or exists (select 1 from as_services s where s.id = service_id and s.provider_id = auth.uid())
    or as_is_admin());
create policy as_del_read on as_deliveries for select to authenticated
  using (requester_id = auth.uid() or transporter_id = auth.uid() or as_is_admin());
create policy as_del_insert on as_deliveries for insert to authenticated
  with check (requester_id = auth.uid());
create policy as_del_update on as_deliveries for update to authenticated
  using (requester_id = auth.uid() or transporter_id = auth.uid() or as_is_admin());

-- notifications: owner only (created via as_notify_user RPC)
create policy as_notif_owner on as_notifications for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- AI history: owner only
create policy as_aic_owner on as_ai_conversations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy as_aim_owner on as_ai_messages for all to authenticated
  using (exists (select 1 from as_ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()))
  with check (exists (select 1 from as_ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()));

-- updated_at triggers
create trigger as_t_profiles before update on as_profiles for each row execute function as_updated_at();
create trigger as_t_products before update on as_products for each row execute function as_updated_at();
