-- AgriSphere seed data — realistic Nigerian agri content.
-- Run AFTER 0001_schema.sql. Idempotent (fixed UUIDs + ON CONFLICT DO NOTHING).
--
-- DEMO USERS: seed rows reference these fixed profile UUIDs. Create matching
-- auth users first (Supabase dashboard > Authentication > Add user, or the
-- Admin API with these exact UUIDs), then profiles are auto-created by the
-- as_handle_new_user trigger; this seed then backfills names/roles.
--   11111111-1111-4111-8111-111111111111  Adaeze Okafor   (farmer, seller)
--   22222222-2222-4222-8222-222222222222  Musa Ibrahim    (trader)
--   33333333-3333-4333-8333-333333333333  Funke Adeyemi   (technician)

-- ---------- categories ----------
insert into as_categories (id, name, slug, icon) values
  ('c0000000-0000-4000-8000-000000000001','Grains','grains','🌾'),
  ('c0000000-0000-4000-8000-000000000002','Fruits','fruits','🍎'),
  ('c0000000-0000-4000-8000-000000000003','Vegetables','vegetables','🥬'),
  ('c0000000-0000-4000-8000-000000000004','Tubers','tubers','🍠'),
  ('c0000000-0000-4000-8000-000000000005','Livestock','livestock','🐄'),
  ('c0000000-0000-4000-8000-000000000006','Poultry','poultry','🐔'),
  ('c0000000-0000-4000-8000-000000000007','Fish','fish','🐟'),
  ('c0000000-0000-4000-8000-000000000008','Fertilizers','fertilizers','🧪'),
  ('c0000000-0000-4000-8000-000000000009','Seeds','seeds','🌱'),
  ('c0000000-0000-4000-8000-000000000010','Animal Feed','animal-feed','🌽'),
  ('c0000000-0000-4000-8000-000000000011','Machinery','machinery','🚜'),
  ('c0000000-0000-4000-8000-000000000012','Farm Equipment','farm-equipment','⚙️')
on conflict (id) do nothing;

-- ---------- demo profiles (backfill names/roles once auth users exist) ----------
insert into as_profiles (id, email, full_name, role, location, business_name)
values
  ('11111111-1111-4111-8111-111111111111','adaeze@example.com','Adaeze Okafor','farmer','Ibadan, Oyo State','Okafor Farms'),
  ('22222222-2222-4222-8222-222222222222','musa@example.com','Musa Ibrahim','trader','Sokoto, Sokoto State','Ibrahim Agro Trade'),
  ('33333333-3333-4333-8333-333333333333','funke@example.com','Funke Adeyemi','technician','Ikeja, Lagos State','AgriCare Services')
on conflict (id) do update set
  full_name = excluded.full_name, role = excluded.role,
  location = excluded.location, business_name = excluded.business_name;

-- ---------- products (prices in kobo) ----------
insert into as_products (id, seller_id, category_id, title, description, price_kobo, unit, stock, location)
values
  ('e0000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000006','Free-Range Eggs','Farm-fresh free-range eggs, sorted and packed in 30-egg crates.',300000,'crate',120,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-222222222222','c0000000-0000-4000-8000-000000000001','Premium Maize Grains','Clean, dry yellow maize. 100kg bags, suitable for feed mills and processors.',2800000,'100kg bag',85,'Sokoto'),
  ('e0000000-0000-4000-8000-000000000012','33333333-3333-4333-8333-333333333333','c0000000-0000-4000-8000-000000000012','Drip Irrigation System','Complete 1-hectare drip irrigation kit with filters and installation guide.',18500000,'set',10,'Lagos'),
  ('e0000000-0000-4000-8000-000000000003','22222222-2222-4222-8222-222222222222','c0000000-0000-4000-8000-000000000011','Tractor Hire (per day)','MF 385 tractor with driver for land preparation. Fuel included.',3500000,'day',3,'Sokoto'),
  ('e0000000-0000-4000-8000-000000000004','33333333-3333-4333-8333-333333333333','c0000000-0000-4000-8000-000000000012','Smart Soil Sensor','Wireless soil moisture + pH sensor with mobile app readings.',9500000,'unit',25,'Lagos'),
  ('e0000000-0000-4000-8000-000000000005','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000003','Fresh Tomatoes','Ripe UTC tomatoes, harvested same-day. Raffia basket of ~25kg.',1500000,'basket',60,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000006','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000004','Yam Tubers (Abuja yam)','Large white yam tubers, well cured for storage.',250000,'tuber',400,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000007','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000006','Broiler Chickens (live)','8-week broilers, average 2.5kg live weight. Vaccinated.',850000,'bird',200,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000008','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000007','Live Catfish','Table-size Clarias, 1kg+ average. Pond-raised.',400000,'kg',150,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000009','22222222-2222-4222-8222-222222222222','c0000000-0000-4000-8000-000000000008','NPK 15-15-15 Fertilizer','Original NPK fertilizer, 50kg bags. Factory sealed.',4200000,'50kg bag',140,'Sokoto'),
  ('e0000000-0000-4000-8000-000000000010','22222222-2222-4222-8222-222222222222','c0000000-0000-4000-8000-000000000009','Hybrid Maize Seeds','Drought-tolerant hybrid maize seed, 10kg pack. 95% germination.',1800000,'10kg pack',90,'Sokoto'),
  ('e0000000-0000-4000-8000-000000000011','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000005','Sokoto Gudali Goats','Healthy weaned goats, 25–30kg. Ideal for breeding or fattening.',6500000,'head',18,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000013','11111111-1111-4111-8111-111111111111','c0000000-0000-4000-8000-000000000002','Pure Honey','Raw, unfiltered honey from Oyo apiaries. 1-litre bottles.',650000,'litre',75,'Ibadan'),
  ('e0000000-0000-4000-8000-000000000014','22222222-2222-4222-8222-222222222222','c0000000-0000-4000-8000-000000000001','Garri (white, 50kg)','Well-fried white garri, stone-free, packed in 50kg bags.',3800000,'50kg bag',110,'Sokoto')
on conflict (id) do nothing;

-- ---------- services ----------
insert into as_services (id, provider_id, title, category, description, price_kobo, price_unit, location)
values
  ('e1000000-0000-4000-8000-000000000001','33333333-3333-4333-8333-333333333333','Tractor Hire with Operator','Tractor Hire','Land ploughing and harrowing with experienced operator.',3500000,'per day','Sokoto'),
  ('e1000000-0000-4000-8000-000000000002','33333333-3333-4333-8333-333333333333','Soil Testing & Analysis','Soil Testing','Full NPK, pH and organic matter lab analysis with recommendations.',1500000,'per sample','Lagos'),
  ('e1000000-0000-4000-8000-000000000003','33333333-3333-4333-8333-333333333333','Poultry Veterinary Visit','Veterinary Care','Farm visit, diagnosis and treatment plan for poultry flocks.',1000000,'per visit','Ibadan'),
  ('e1000000-0000-4000-8000-000000000004','33333333-3333-4333-8333-333333333333','Agribusiness Consulting','Farm Consulting','One-on-one session on farm planning, costing and market access.',2500000,'per session','Abuja'),
  ('e1000000-0000-4000-8000-000000000005','22222222-2222-4222-8222-222222222222','Combine Harvesting','Harvesting','Mechanized maize/rice harvesting, grain loss below 2%.',2000000,'per hectare','Kaduna'),
  ('e1000000-0000-4000-8000-000000000006','33333333-3333-4333-8333-333333333333','Drone Crop Spraying','Irrigation','Precision spraying with agricultural drones.',1200000,'per hectare','Ogun'),
  ('e1000000-0000-4000-8000-000000000007','22222222-2222-4222-8222-222222222222','Grain Storage','Storage','Secure ventilated warehouse storage for grains.',800000,'per tonne/month','Kano'),
  ('e1000000-0000-4000-8000-000000000008','22222222-2222-4222-8222-222222222222','Farm Produce Haulage','Transportation','Truck haulage of produce from farm gate to market.',5000000,'per trip','Lagos')
on conflict (id) do nothing;

-- ---------- community posts ----------
insert into as_posts (id, author_id, type, body, location)
values
  ('e2000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','tip','Tip: mulch your tomato beds with dry grass during the dry season. It keeps soil moisture for 3 extra days and cuts watering labour almost in half.','Ibadan'),
  ('e2000000-0000-4000-8000-000000000002','22222222-2222-4222-8222-222222222222','post','Just restocked NPK 15-15-15 and hybrid maize seeds ahead of the planting season. Traders and farmers in Sokoto, my store is open all week.','Sokoto'),
  ('e2000000-0000-4000-8000-000000000003','33333333-3333-4333-8333-333333333333','question','My broilers are 6 weeks old but a few are sneezing. No mortality yet. What should I check first before calling a vet?','Lagos'),
  ('e2000000-0000-4000-8000-000000000004','11111111-1111-4111-8111-111111111111','showcase','Harvest day! 400 tubers of Abuja yam from our half-hectare plot this season. Good soil prep really pays off.','Ibadan'),
  ('e2000000-0000-4000-8000-000000000005','33333333-3333-4333-8333-333333333333','tip','Soil test before you fertilize. I have seen farmers waste ₦200k on the wrong NPK blend. A ₦15k test saves you ten times that.','Lagos'),
  ('e2000000-0000-4000-8000-000000000006','22222222-2222-4222-8222-222222222222','question','Who else is moving maize to the south this month? Looking to share truck space from Sokoto to Onitsha to cut haulage cost.','Sokoto')
on conflict (id) do nothing;
