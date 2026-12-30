-- AgriSphere Academy seed — 0002
-- 12 prewritten courses, 4 lessons each, 1 quiz per course (5 questions each).
-- Idempotent: fixed UUIDs + ON CONFLICT DO NOTHING.
-- All body content is original teaching material with Nigerian context.

-- ================= COURSE 1: Crop Production Basics =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000001', 'Crop Production Basics', 'crop-production',
'Start farming with confidence: choose the right crops, prepare your land, plant correctly and manage your farm through to a successful harvest.',
'Crops', 'beginner', '🌱', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 1, 'Choosing the Right Crop',
$$Every successful farm starts before the first seed goes into the ground — with choosing the right crop. The crop you pick must match three things: your soil and climate, your budget, and your market. A maize farmer in Kaduna succeeds for the same reason a rice farmer in Ebonyi succeeds — both planted what their environment supports.

Start with your rainfall. Crops like cassava and yam tolerate dry spells, while rice needs plenty of water. Ask farmers around you what grows well locally — they have years of free research you can borrow. Next, check your soil type. Sandy soils drain fast and suit groundnuts and cowpea; loamy soils are the best all-rounders for maize and vegetables.

Then think about money. Some crops cost more to establish — cassava stems are cheap, while quality maize seed plus fertilizer can cost ₦40,000–₦60,000 per hectare to get going. Finally, and most importantly, check your market before you plant. Visit nearby markets and ask traders what they buy in volume and at what price. A bumper harvest you cannot sell is a loss, not a success.

Practical step for this week: list five crops grown in your area, note their seed costs, and ask three traders which ones they would buy from you at harvest time. Plant only the crops that pass all three tests — environment, budget and market.$$,
10),
('d0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 2, 'Land Preparation Done Right',
$$Good land preparation can add 20–30 percent to your yield, and poor preparation can wipe out a season. After bush clearing, the goal is a clean, level seedbed where seeds can germinate evenly and roots can breathe.

There are two main approaches. Conventional tillage — ploughing and harrowing — buries weeds and loosens the soil, but it is expensive and exposes soil to erosion. Minimum or zero tillage disturbs the soil less, keeps moisture better and costs less, but demands stronger weed control. For most smallholders, a middle path works best: clear thoroughly, make ridges or mounds by hand or with a small tractor, and keep the soil covered with mulch where possible.

Timing matters more than machinery. Prepare your land 2–3 weeks before the rains are well established so the first good rains soften the soil for planting, not for ploughing. Ridges should run across the slope on sloping land — never up and down — so rainwater soaks in instead of washing your topsoil away. Each ridge lost to erosion is fertilizer you paid for flowing downhill.

Watch your costs: hiring a tractor for ploughing in Nigeria typically runs ₦25,000–₦40,000 per hectare depending on your state. Compare that with family or hired labour for manual ridging at roughly ₦8,000–₦15,000 per day per person. Budget this before the season, not during it, when every farmer is competing for the same machines.$$,
10),
('d0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 3, 'Planting: Spacing, Depth and Timing',
$$Most yield losses blamed on "bad seed" are actually planting mistakes. Three things decide whether your crop establishes well: when you plant, how deep, and how far apart.

Plant with the rain, not before it. For maize, wait until the soil is moist to at least 5 cm depth after the first real rains — usually late March to May in the south, June in the north. Planting into dry soil because you are in a hurry gives you patchy germination and wasted seed.

Depth is a simple rule: plant at 2–3 times the seed diameter. Maize goes 3–5 cm deep; tiny vegetable seeds barely need covering — just press them into moist soil and dust with fine soil. Too deep and the seedling exhausts its food before reaching light; too shallow and birds and sun destroy it.

Spacing decides your final plant population, and population decides yield. Maize at 75 cm between rows and 25 cm within the row gives about 53,000 plants per hectare — the sweet spot for most varieties. That means one seed per hole, not three. It feels wasteful to thin, but crowded plants produce tiny cobs. Cassava cuttings go 1 m by 1 m — 10,000 stands per hectare. Always buy certified seed from a known agro-dealer, and do a germination test: 100 seeds on wet tissue for a week should give you at least 85 sprouts. Below that, buy different seed.$$,
10),
('d0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 4, 'Crop Management Through the Season',
$$Planting is the beginning, not the end. What happens in the 8–16 weeks after planting decides your harvest. The three jobs are weeding, feeding and watching.

Weed early and weed twice. The first weeding at 2–3 weeks after emergence is the most important — weeds at this stage steal the nutrients meant for your young crop and can cut maize yields by half. A second weeding at 5–6 weeks is usually enough for maize and cassava. Never let weeds set seed in your field; every weed that seeds this year is ten weeds next year.

Feed the crop at the right time. For maize, apply NPK 15-15-15 at planting (about 200 kg per hectare, roughly 4 bags), then top-dress with urea (46-0-0) at 4–6 weeks when the crop is knee-high — about 100 kg per hectare (2 bags). For cassava, one application of NPK at 6–8 weeks is enough. Fertilizer applied late is money thrown away because the crop can no longer use it fully.

Walk your farm every week with your eyes open. Look under leaves for pests, check for yellowing (often nitrogen hunger), wilting, or strange spots. Catching fall armyworm in maize within the first days means you can control it cheaply; discovering it after it has bored into the cobs means the damage is done. Keep a small notebook: date, what you saw, what you did. That record is what turns a farmer into a professional.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Crop Production Basics Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 1,
'Before choosing a crop to plant, what is the MOST important market check to make?',
'["Ask traders what they buy in volume and at what price", "Check social media for trending crops", "Plant whatever your neighbour planted last year", "Choose the crop with the prettiest packaging"]',
0,
$$A bumper harvest you cannot sell is a loss. Visiting traders to confirm real demand and prices before planting protects you from growing a crop with no buyers.$$),
('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 2,
'What is the correct planting depth rule for seeds?',
'["Plant at 2-3 times the seed diameter", "Always plant 10 cm deep", "Scatter seeds on the surface", "Bury all seeds 1 cm deep"]',
0,
$$The 2–3x diameter rule works for every crop: deep enough for moisture contact, shallow enough that the seedling reaches light before exhausting its food reserves.$$),
('c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 3,
'For maize, what spacing gives roughly 53,000 plants per hectare?',
'["75 cm between rows and 25 cm within the row", "1 m by 1 m", "30 cm between rows and 10 cm within the row", "Broadcast the seeds randomly"]',
0,
$$75 x 25 cm spacing with one seed per hole gives the target population. Crowded plants compete and produce tiny cobs; too sparse wastes land.$$),
('c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 4,
'When should the first weeding of maize be done?',
'["2-3 weeks after emergence", "At harvest time", "Only when weeds are taller than the crop", "Weeding is not necessary"]',
0,
$$Early weeds steal nutrients from young crops and can halve maize yields. The first weeding at 2–3 weeks is the single most important one.$$),
('c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 5,
'When should urea top-dressing be applied to maize?',
'["At 4-6 weeks, when the crop is knee-high", "At planting time", "After harvest", "Only in the dry season"]',
0,
$$Top-dressing at knee-high stage (4–6 weeks) puts nitrogen down exactly when maize needs it most for rapid growth. Applied late, the crop cannot use it fully.$$)
on conflict (id) do nothing;

-- ================= COURSE 2: Poultry Farming =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000002', 'Poultry Farming', 'poultry-farming',
'Raise healthy, profitable birds: brooding, feeding, vaccination and biosecurity for layers and broilers — from day-old chicks to market.',
'Livestock', 'beginner', '🐔', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002', 1, 'Setting Up: Housing and Equipment',
$$Chicks die fastest from cold, draught and dirty water — in that order. Your housing must solve all three before the birds arrive. A good poultry house is dry, well-ventilated but draught-free, and easy to clean.

For 100 broilers you need about 9–10 square metres of floor space (roughly 1 sqm per 10 birds at finishing). Walls can be half block and half wire mesh for airflow; the roof must not leak, and the floor should be concrete or well-compacted earth covered with 5–8 cm of dry litter — wood shavings are best, never sawdust (it causes respiratory problems).

Before chicks arrive, clean and disinfect everything: wash drinkers and feeders, spray the house with a poultry disinfectant, and rest the house empty for at least a week if it held birds before. Set up a brooding corner with a heat source — charcoal pots, kerosene stoves or electric bulbs — ringed by a low guard so chicks stay near the heat. Place feeders and drinkers so every chick can reach feed and water within a few steps of hatching out of the box.

Budget realistically: a simple deep-litter house for 200 birds costs roughly ₦150,000–₦300,000 to build depending on materials, while feeders, drinkers and a heat source add about ₦30,000–₦50,000. Never borrow the full setup cost — start with the number of birds your cash can feed to market weight.$$,
10),
('d0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', 2, 'Brooding: The First Three Weeks',
$$The first three weeks decide everything. A chick that is chilled or starved in week one never catches up, no matter how much you feed it later. Brooding is simply acting as the mother hen: giving warmth, feed and water around the clock.

Temperature is the master variable. Start at 32–35°C under the heat source for week one, then reduce by about 2–3°C each week until you reach room temperature around week three or four. You do not need a thermometer if you read the chicks: huddled tightly under the heat means too cold, spread out panting at the edges means too hot, and chicks evenly scattered, eating and drinking, means just right.

Feed starter crumble from day one — broiler starter (23% protein) for broilers, chick mash for layers — and never let feeders run empty in the first two weeks. Water is even more critical: dip each chick's beak in water on arrival so they learn where it is, and add glucose plus vitamins to the first drinking water to fight transport stress. Change litter when it gets damp or caked; wet litter breeds coccidiosis, the silent killer of young birds.

Count your chicks morning and night. Mortality above 2% in the first week signals a problem — usually cold, bad water or weak chicks from the hatchery. Remove dead birds immediately, far from the pen, and wash your hands before handling the rest.$$,
12),
('d0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000002', 3, 'Feeding for Growth and Eggs',
$$Feed is 70% of your cost in poultry, so feeding right is where profit is made or lost. Different birds need different feed at different ages — there is no single "chicken feed".

Broilers follow three phases: starter (0–3 weeks, 23% protein), grower (4–5 weeks, 20% protein) and finisher (6 weeks to market, 19% protein). A broiler eats about 4–4.5 kg of feed to reach 2–2.5 kg live weight in 6–8 weeks. Layers follow chick mash (0–8 weeks), grower mash (9–18 weeks), then layer mash (18+ weeks, 16–17% protein with extra calcium for shells). Never feed layer mash to young chicks — the calcium damages their kidneys.

Buy feed from reputable mills and check the production date; feed older than 6–8 weeks loses vitamin strength and may harbour mould. Store bags off the floor on pallets in a dry, rat-proof room. A laying hen eats 110–120 g per day — for 100 layers that is about 12 kg daily, roughly a 25 kg bag every two days. At current prices (₦18,000–₦25,000 per 25 kg bag depending on brand and region), feed for 100 layers costs about ₦270,000–₦375,000 per month. Your egg price must cover this with margin — do the maths before you buy the chicks, not after.

Clean water every day, always. A bird off water for a day drops production for a week.$$,
12),
('d0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000002', 4, 'Vaccination, Biosecurity and Selling',
$$Disease can wipe out a flock in days. Vaccination is cheap insurance, and biosecurity — keeping germs out — is free insurance. You need both.

Follow this standard schedule for layers and broilers: day 1 Marek's (done at hatchery), day 7 Newcastle (La Sota) via drinking water, day 14 Gumboro (IBD) via drinking water, day 21 repeat Gumboro, day 28 Newcastle (La Sota) again, and for layers continue with fowl pox at 6 weeks, Newcastle (Komarov) at 8 weeks, and deworming from 10 weeks. Always buy vaccines from a vet shop with a working fridge, transport them in a cool box, and use mixed vaccine within two hours — dead vaccine protects nobody.

Biosecurity rules that cost nothing: one footbath with disinfectant at the pen door and actually use it; no visitors inside the pen; quarantine any new bird for two weeks; never borrow equipment from another farm; sell sick birds last and handle them last. Most outbreaks are carried in on feet, crates and hands.

When selling broilers at 6–8 weeks (2–2.5 kg), target festive periods — Christmas, Easter, Salah — when prices peak at ₦6,000–₦9,000 per bird. Layers give you daily cash: 100 good layers produce 80–90 eggs daily, about 3 crates, selling at ₦2,500–₦4,000 per crate depending on your area. Keep simple records of every bag of feed and every crate sold — profit hides in those numbers.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'Poultry Farming Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000002', 1,
'What brooding temperature is required under the heat source in week one?',
'["32-35°C", "20-22°C", "40-42°C", "Room temperature is fine"]',
0,
$$Day-old chicks cannot regulate body heat. 32–35°C for week one, dropping 2–3°C weekly, is the standard that prevents chilling losses.$$),
('c0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000002', 2,
'Your chicks are huddled tightly directly under the heat source. What does this mean?',
'["They are too cold — increase the heat", "They are too hot — reduce the heat", "The temperature is perfect", "They are ready for market"]',
0,
$$Chick behaviour is your thermometer: huddled under heat = too cold, panting at edges = too hot, evenly spread and active = just right.$$),
('c0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000002', 3,
'Why should you never feed layer mash to young chicks?',
'["The high calcium damages their kidneys", "It is too expensive", "Chicks cannot eat mash", "It makes them grow too fast"]',
0,
$$Layer mash contains extra calcium for eggshells, which damages the kidneys of young chicks. Use chick mash, then grower, then layer mash at 18+ weeks.$$),
('c0000000-0000-4000-8000-000000000009', 'b0000000-0000-4000-8000-000000000002', 4,
'What is the correct Newcastle (La Sota) vaccination timing?',
'["Day 7 and day 28 via drinking water", "Only once at 6 months", "Only when birds look sick", "Every day for a week"]',
0,
$$Newcastle La Sota is given at day 7 and repeated at day 28 through drinking water. Vaccination prevents disease — it cannot cure birds that are already sick.$$),
('c0000000-0000-4000-8000-000000000010', 'b0000000-0000-4000-8000-000000000002', 5,
'Which biosecurity practice costs nothing but prevents most outbreaks?',
'["Using a footbath and restricting visitors to the pen", "Buying the most expensive disinfectant", "Vaccinating every day", "Keeping birds in the dark"]',
0,
$$Most outbreaks ride in on feet, crates and hands. A working footbath at the door and no visitors inside the pen block the main routes germs travel.$$)
on conflict (id) do nothing;

-- ================= COURSE 3: Livestock Management =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000003', 'Livestock Management', 'livestock-management',
'Go beyond the basics: breeding, nutrition, health programmes and record keeping for cattle, goats and sheep that grow your herd and your income.',
'Livestock', 'intermediate', '🐄', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000003', 1, 'Housing and Handling Facilities',
$$Cattle, goats and sheep do not need fancy buildings, but they do need dry ground, shade, clean water and a way to handle them safely. A stressed animal gains no weight, gives less milk and falls sick more easily — good housing is really about calm animals.

For small ruminants, a raised slatted floor keeps goats and sheep dry and away from their droppings, which cuts worm infections dramatically. Allow about 1–1.5 square metres per goat. For cattle, a simple open-sided shed with a roof and dry bedding is enough; each animal needs 3–4 square metres under cover plus a fenced paddock. Always provide shade — heat stress alone can drop a cow's milk by 20%.

Water points matter more than most farmers realise. A lactating cow drinks 40–60 litres a day; goats and sheep need 4–8 litres. Place water where animals do not have to walk far, and clean troughs weekly — dirty water spreads disease faster than almost anything else.

Build a simple crush or race for handling: two strong rails forming a narrow passage where one animal at a time can be held for vaccination, deworming or treatment. Without it, every health task becomes a rodeo, animals get injured, and you will skip treatments you should not skip. Fence paddocks with barbed wire or live fencing (e.g. Jatropha) so animals do not wander into farms and cause the conflicts that destroy many livestock businesses.$$,
10),
('d0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000003', 2, 'Feeding and Nutrition',
$$An animal is a feed-converting machine: what goes in decides what comes out. The foundation is forage — grass and legumes — and everything else is a supplement. Never invert that order.

In the rainy season, natural pasture is usually enough for maintenance, but in the dry season (November–March in most of Nigeria) grass dries out and loses protein. This is when animals lose weight, milk dries up and deaths spike. Plan for it: conserve hay or silage during the rains, and plant fodder trees like Leucaena and Gliricidia whose leaves stay green and protein-rich in the dry season.

Concentrate supplementation pays when targeted. A lactating cow or a finishing ram deserves 1–2 kg of concentrate daily (maize bran, brewers' grain, cottonseed cake). Salt licks are non-negotiable — provide mineral blocks always; mineral deficiency causes poor fertility and weak kids and calves. For goats, beware of feeding too much grain at once — it causes bloat and acidosis that can kill within hours. Introduce any new feed gradually over 7–10 days.

Do the economics: a 50 kg bag of concentrate at ₦12,000–₦18,000 fed at 1 kg/day to a finishing goat for 90 days costs about ₦21,600–₦32,400. If that goat gains 8–10 kg and sells for ₦25,000–₦40,000 more at Salah, the margin is real — but only if you measured the starting weight and tracked the cost. Guesswork is how feed money disappears.$$,
12),
('d0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000003', 3, 'Health: Deworming, Vaccination and Common Diseases',
$$Treat animal health as a calendar, not a crisis response. Three scheduled jobs keep most herds healthy: deworming, vaccination and hoof/skin care.

Deworm strategically, not randomly. In Nigeria's climate, deworm small ruminants at the start of the rains (April/May), mid-rains (July/August) and end of rains (October/November) — worms thrive in wet pasture. Rotate dewormer types (albendazole, ivermectin, levamisole) to slow drug resistance, and always dose by weight; under-dosing breeds resistant worms. A simple weigh band around the chest gives a usable estimate.

Vaccinate annually against the big killers: PPR (peste des petits ruminants) for goats and sheep, anthrax and blackleg (black quarter) for cattle, and contagious bovine pleuropneumonia (CBPP) where it is a risk. Time vaccinations for 2–4 weeks before the high-risk season and keep the cold chain — dead vaccine from a warm bottle protects nothing.

Learn the warning signs: an animal off its feed, isolated from the group, with a dull coat, diarrhoea, coughing or limping needs attention today, not next week. Trypanosomiasis (sleeping sickness from tsetse flies) shows as wasting and anaemia in endemic zones — ask your vet about preventive treatment. Keep a medicine box with dewormer, wound spray, multivitamins and a thermometer; a temperature above 40°C means fever and a vet call. Prevention always costs less than treatment — one PPR outbreak can kill half your goats in a week.$$,
12),
('d0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000003', 4, 'Breeding and Herd Records',
$$Your herd improves only if you breed deliberately. Keep the best, cull the worst, and write everything down — memory is not a record system.

One healthy male serves many females: one buck to 20–25 does, one ram to 25–30 ewes, one bull to 25–30 cows. Replace breeding males every 2–3 years to avoid inbreeding, which shows up as weak offspring, poor growth and infertility. Never breed close relatives. Select females that kid or calve regularly, raise their young well and stay healthy — a doe that twins every year is worth more than a pretty one that does not.

Time breeding so births land in the good season. For goats, mating in June–August gives births in November–January when forage is still reasonable and kids avoid the worst rains. Gestation is about 5 months for goats and sheep, 9 months for cattle — mark expected birth dates on a calendar and watch those females closely.

Records are the difference between a hobby and a business. For each animal keep: ID/tag number, birth date, parents, vaccinations, deworming dates, treatments, weight checks and sale or death details. A simple exercise book works. These records tell you which animals earn their keep: the cow that calves every 12 months versus the one that calves every 20 months, the buck whose kids grow fastest. Cull consistently poor performers — sentimentality is expensive. Sell breeding stock with their records; documented animals fetch premium prices from serious buyers.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'Livestock Management Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000011', 'b0000000-0000-4000-8000-000000000003', 1,
'Why is a raised slatted floor recommended for goats and sheep?',
'["It keeps them dry and away from droppings, cutting worm infections", "It makes them grow wool faster", "It is required by law", "It keeps them warm at night"]',
0,
$$Worm larvae live in droppings on the ground. Raising animals above their waste breaks the worm cycle and is one of the cheapest health interventions available.$$),
('c0000000-0000-4000-8000-000000000012', 'b0000000-0000-4000-8000-000000000003', 2,
'How much water does a lactating cow need per day?',
'["40-60 litres", "5 litres", "10 litres", "Water is optional if grass is green"]',
0,
$$A milking cow drinks 40–60 litres daily. Under-watered cows drop milk fast, so water points must be close, clean and always available.$$),
('c0000000-0000-4000-8000-000000000013', 'b0000000-0000-4000-8000-000000000003', 3,
'When should small ruminants be dewormed in Nigeria?',
'["Start, middle and end of the rainy season", "Once every five years", "Only when they look fat", "Every day"]',
0,
$$Worms thrive on wet pasture, so deworm at the start (Apr/May), middle (Jul/Aug) and end (Oct/Nov) of the rains, rotating drug types to fight resistance.$$),
('c0000000-0000-4000-8000-000000000014', 'b0000000-0000-4000-8000-000000000003', 4,
'How often should a breeding buck be replaced to avoid inbreeding?',
'["Every 2-3 years", "Never — keep him for life", "Every month", "Only when he dies"]',
0,
$$Keeping the same male too long leads to inbreeding: weak offspring, poor growth and infertility. Rotate breeding males every 2–3 years.$$),
('c0000000-0000-4000-8000-000000000015', 'b0000000-0000-4000-8000-000000000003', 5,
'What is the gestation period of goats and sheep?',
'["About 5 months", "About 9 months", "About 12 months", "About 2 weeks"]',
0,
$$Goats and sheep carry for about 5 months (cattle about 9). Knowing this lets you plan mating so births land in the favourable season.$$)
on conflict (id) do nothing;

-- ================= COURSE 4: Fish Farming =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000004', 'Fish Farming', 'fish-farming',
'Build a profitable catfish or tilapia farm: pond construction, stocking, feeding, water quality and harvest — step by step.',
'Fisheries', 'beginner', '🐟', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000004', 1, 'Choosing Your System: Ponds, Tanks and Cages',
$$Fish farming in Nigeria is dominated by African catfish (Clarias gariepinus) because it grows fast, tolerates low oxygen and has a ready market. Tilapia is a strong second choice where water supply is reliable. Your first decision is the production system, and it comes down to land, water and capital.

Earthen ponds are cheapest to build — dig, compact, done — and the natural food in the pond supplements your feed. But they need the right soil (clay that holds water; sandy soil leaks money away) and a reliable water source. Concrete tanks cost more (roughly ₦250,000–₦500,000 for a standard 3m x 2m x 1.2m tank setup) but give full control, easy harvesting and suit small urban plots. Plastic/mobile tanks and tarpaulin ponds sit in between — quick to set up, good for starters testing the business with 500–1,000 fish.

Whichever you choose, three rules are non-negotiable. One: water in and water out — you must be able to fill and drain completely. Two: no flooding path — site ponds above flood level or one rainy season can wash your stock into the river. Three: security — fish theft is real; fence the farm and, if possible, keep it near where you live.

Start small and learn: 1,000 catfish juveniles in one tank or pond teach you everything about feeding, water and markets before you scale to 10,000. Most failed fish farms failed at 10,000 fish because the farmer never mastered 1,000.$$,
10),
('d0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000004', 2, 'Stocking and Water Quality',
$$Stocking density is where beginners lose money twice: too few fish wastes the pond, too many stunts growth and kills fish. For catfish in earthen ponds, 3–5 fish per square metre is safe for beginners; in concrete tanks with good water exchange, 50–100 per cubic metre is workable. Tilapia needs lower densities and better water.

Buy juveniles (fingerlings 5–10 g or juveniles 10–50 g) only from reputable hatcheries — ask other farmers which hatchery's fish actually grow. Transport them early morning or evening in oxygenated bags, and acclimatise: float the bags in the pond for 20–30 minutes so temperatures equalise, then release gently. Stock in the cool of the day, never at noon.

Water quality is invisible but decisive. The essentials: dissolved oxygen above 4 mg/l (fish gasping at the surface at dawn means oxygen crashed overnight — change water immediately), pH between 6.5 and 8.5, and temperature 25–32°C for catfish. You do not need a lab: a simple pH strip and your eyes are enough to start. Green water (phytoplankton bloom) is good in moderation — it feeds the pond — but thick dark green or foul-smelling water means overfeeding and waste build-up.

Change 20–30% of the water weekly in tanks, or flow-through continuously if water is abundant. Never change all the water at once — the shock kills more fish than the dirty water did. And never let rain runoff from fertilised farmland drain into your pond; pesticides in runoff are a classic mass-mortality cause.$$,
12),
('d0000000-0000-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000004', 3, 'Feeding for Fast Growth',
$$Feed is 60–70% of fish farming cost, and feeding is a skill: the right feed, the right amount, at the right time. Catfish need 40–45% crude protein as juveniles, stepping down to 35–38% as they grow. Use quality floating feed from known brands — cheap feed with poor protein gives poor growth no matter how much you throw in.

Feed by body weight, the professional way: juveniles get 5% of their body weight daily, growers 3%, and fish near market size 1.5–2%. In practice: sample 20 fish monthly, weigh them, multiply average weight by number of fish, and calculate the daily ration. Split it into two or three feedings — morning and evening. Feed only what they eat in 15–20 minutes; uneaten feed rots, poisons the water and wastes your money.

A 1,000-fish batch of catfish eats roughly 1.2–1.5 tonnes of feed to reach 1 kg average weight in 5–6 months. At ₦35,000–₦50,000 per 15 kg bag of quality feed, that is ₦2.8–₦5 million in feed — this is why you must know your numbers before stocking. Feed conversion ratio (FCR) is your scorecard: kilograms of feed per kilogram of fish. Good catfish FCR is 1.2–1.5. If yours is above 2, something is wrong — poor feed, overstocking or disease.

Store feed in a cool dry place, use within 3 months of manufacture, and never feed mouldy feed — aflatoxin kills fish and the poison can pass to consumers.$$,
12),
('d0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000004', 4, 'Health, Harvest and Selling',
$$Healthy fish are active, eat eagerly and have intact skin and fins. Trouble signs: fish hanging at the surface gasping, refusing feed, white spots or patches, swollen bellies, or sudden deaths. Most fish disease is really water disease — fix water first, medicate second.

Prevent the common killers: quarantine new stock for a week where possible, disinfect nets and equipment between ponds (a salt or potassium permanganate dip works), never overfeed, and handle fish gently — damaged skin invites infection. If disease strikes, remove dead fish immediately (they spread pathogens fast), reduce feeding, improve water exchange, and consult a fisheries extension officer before buying drugs. Random antibiotics in the water usually waste money and breed resistance.

Harvest catfish at 1 kg and above — that is the size Nigerian buyers pay best for, typically ₦1,800–₦3,000 per kg live weight depending on location and season. Partial harvest with a seine net lets you sell the biggest fish first and give the rest room to grow. For full harvest, drain the pond gradually and collect fish in the early morning when it is cool.

Sell smart: table-size fresh catfish to local markets and pepper-soup joints, smoked catfish (which keeps for weeks) to distant buyers at 2–3x the fresh price per kg equivalent. Smoking is a genuine value-addition business — a simple smoking kiln costs ₦50,000–₦150,000 and turns perishable harvest into storable product. Line up at least two buyers before harvest day; fish waits for nobody.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000004', 'Fish Farming Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000016', 'b0000000-0000-4000-8000-000000000004', 1,
'Why is African catfish the most farmed fish in Nigeria?',
'["It grows fast, tolerates low oxygen and has ready market demand", "It needs no feed", "It lives without water", "It is the cheapest fish to buy"]',
0,
$$Catfish suits Nigerian conditions: fast growth, hardy in low-oxygen water, and strong consumer demand for fresh and smoked catfish.$$),
('c0000000-0000-4000-8000-000000000017', 'b0000000-0000-4000-8000-000000000004', 2,
'Fish are gasping at the water surface at dawn. What is the likely problem and fix?',
'["Dissolved oxygen crashed overnight — change water immediately", "They are hungry — double the feed", "The water is too clean", "This is normal behaviour"]',
0,
$$Dawn gasping signals low dissolved oxygen, often from overfeeding and waste. Immediate partial water change saves the stock; adding more feed makes it worse.$$),
('c0000000-0000-4000-8000-000000000018', 'b0000000-0000-4000-8000-000000000004', 3,
'What feeding rate is correct for catfish juveniles?',
'["5% of body weight daily, split into 2-3 feedings", "As much as they can eat all day", "Once a week", "10% of body weight in one feeding"]',
0,
$$Juveniles need 5% of body weight daily (3% for growers, 1.5–2% near market size), split across feedings, with only what they finish in 15–20 minutes.$$),
('c0000000-0000-4000-8000-000000000019', 'b0000000-0000-4000-8000-000000000004', 4,
'What is a good feed conversion ratio (FCR) for catfish?',
'["1.2-1.5 kg of feed per kg of fish", "5 kg of feed per kg of fish", "FCR does not matter", "0.1 kg of feed per kg of fish"]',
0,
$$Good catfish FCR is 1.2–1.5. Above 2.0 signals poor feed, overstocking or disease — and profit leaking away with every bag.$$),
('c0000000-0000-4000-8000-000000000020', 'b0000000-0000-4000-8000-000000000004', 5,
'What harvest size gets the best price for catfish in Nigeria?',
'["1 kg and above", "100 g", "10 kg", "Size does not affect price"]',
0,
$$Table size of 1 kg+ is what buyers pay best for (₦1,800–₦3,000/kg). Smoking adds further value, keeping for weeks at 2–3x the fresh price equivalent.$$)
on conflict (id) do nothing;

-- ================= COURSE 5: Soil Management & Fertility =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000005', 'Soil Management & Fertility', 'soil-management',
'Your soil is your factory. Learn soil types, testing, organic matter, liming and precise fertilizer use to rebuild fertility and cut input costs.',
'Crops', 'intermediate', '🧪', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000005', 1, 'Know Your Soil Type',
$$Everything starts with knowing what you are standing on. Nigerian soils fall mainly into three textures, and you can identify yours with your hands — no lab needed for the first test.

Take a handful of moist soil and squeeze it. Sandy soil falls apart and feels gritty — it drains fast, warms quickly but holds little water or nutrients. Clay soil forms a sticky ball you can mould like plasticine — it holds water and nutrients well but gets waterlogged and hard to work. Loam feels soft, holds a loose ball that crumbles when poked — the ideal balance, and the target you build toward.

Most Nigerian farmland is sandy loam or loamy sand: decent but hungry, losing nutrients to leaching every rainy season. That is why continuous cropping without returning organic matter steadily impoverishes them. The ribbon test refines your reading: squeeze a ball and press it between thumb and finger — a ribbon longer than 5 cm means heavy clay; no ribbon at all means sand.

Why does this matter practically? Fertilizer on sand must be split into smaller, more frequent doses or the rains wash it below the roots. On clay, avoid working the soil when wet (you destroy its structure) and manage drainage. And soil colour tells a story too: dark topsoil means organic matter — protect it; pale or reddish subsoil exposed at the surface means erosion has already stolen your best layer. Your first soil-improvement job is always: stop the bleeding (erosion), then feed the soil.$$,
10),
('d0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000005', 2, 'Soil Testing and pH Management',
$$Fertilizer without a soil test is like drugs without a diagnosis — you might get lucky, but you will often waste money or cause harm. A proper soil test costs ₦5,000–₦15,000 at a university or state ADP lab and tells you pH, organic matter, nitrogen, phosphorus, potassium and more. Test every 2–3 years, sampling 15–20 spots per field in a zigzag at 0–20 cm depth, mixed into one composite sample.

The number most farmers ignore is pH. Most crops want pH 5.5–7.0. Below 5.5 (acidic — common in high-rainfall southern Nigeria), phosphorus gets locked up and aluminium toxicity stunts roots; your fertilizer sits in the soil while the crop starves. The fix is liming: agricultural lime at 1–2 tonnes per hectare raises pH roughly one unit on sandy soils (clay needs more). Apply lime 2–3 months before planting so it reacts — liming at planting is nearly useless.

Above 7.5 (alkaline — parts of the north), iron and zinc become unavailable and leaves yellow between the veins. Elemental sulphur or acidifying fertilizers help, but this is rarer in Nigeria than acidity.

A simple field pH kit (₦3,000–₦8,000) gives a usable reading in minutes and is worth owning. Rule of thumb: if your soil is acidic and you have never limed, you are probably losing 20–40% of your fertilizer's value. Fix pH first, then fertilize — it is the cheapest yield increase in agronomy.$$,
10),
('d0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000005', 3, 'Organic Matter: Compost and Manure',
$$Organic matter is the difference between soil and dirt. It holds water, feeds soil life, slowly releases nutrients and makes fertilizer work better. Nigerian soils typically have under 2% organic matter — building it to 3–4% transforms a farm.

Farmyard manure is the classic input: cattle, goat or poultry manure at 5–10 tonnes per hectare before planting. But raw manure burns crops and carries weed seeds — compost it first. A simple compost heap: alternate layers of green material (fresh weeds, kitchen waste), brown material (dry leaves, straw) and manure, keep it as moist as a wrung sponge, and turn it every 2–3 weeks. In 8–12 weeks you have dark, crumbly compost worth more than the bag of fertilizer you did not buy.

Poultry manure is the strongest (high nitrogen) — use sparingly, about half the rate of cattle manure, and always composted. A smart rotation: apply compost/manure one season, then lighter fertilizer top-ups the next, since organic matter releases nutrients over 2–3 years.

Cover crops and mulch do the same job while you farm: plant mucuna or cowpea as a cover, or mulch with crop residues 5–10 cm thick. Mulch cuts evaporation by up to 70%, smothers weeds and feeds earthworms. Never burn crop residues — each burning destroys organic matter it took a season to build and kills the soil life your crops depend on. The farmer who stops burning sees the difference within two seasons.$$,
12),
('d0000000-0000-4000-8000-000000000020', 'a0000000-0000-4000-8000-000000000005', 4, 'Fertilizer: Right Source, Rate, Time and Place',
$$Fertilizer is expensive, so precision is profit. The 4R framework — right source, right rate, right time, right place — turns fertilizer from a gamble into an investment.

Right source: NPK 15-15-15 or 20-10-10 supplies all three majors at planting; urea (46-0-0) is pure nitrogen for top-dressing; SSP/TSP supply phosphorus where soils test low. Match the product to the need — buying NPK when only nitrogen is lacking wastes money on phosphorus and potassium you do not need.

Right rate: base it on crop and soil test. General guides for Nigerian conditions — maize: 200 kg/ha NPK at planting + 100 kg/ha urea top-dress; rice: 200–300 kg/ha NPK + 100 kg/ha urea split twice; cassava: 400 kg/ha NPK once. A 50 kg bag of NPK at ₦35,000–₦50,000 means maize fertilizer costs roughly ₦140,000–₦200,000 per hectare — know this before planting so the budget exists.

Right time: basal at planting, top-dress at active growth (knee-high for maize, tillering for rice). Late nitrogen grows leaves, not grain.

Right place: band fertilizer 5–8 cm beside and below the seed — never in direct contact (it burns). Broadcasting on the surface loses up to half the nitrogen to the air. And always apply to moist soil, ideally just before rain — fertilizer on dry soil sits useless, and on flooded rice fields it washes away. Record every application: date, product, rate. That record plus your yield tells you your true return on fertilizer next season.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000005', 'Soil Management & Fertility Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000021', 'b0000000-0000-4000-8000-000000000005', 1,
'In the squeeze test, soil that forms a loose ball which crumbles when poked is:',
'["Loam — the ideal balance", "Pure sand", "Heavy clay", "Gravel"]',
0,
$$Loam holds a loose ball that crumbles — the ideal mix of sand, silt and clay with good drainage and nutrient retention.$$),
('c0000000-0000-4000-8000-000000000022', 'b0000000-0000-4000-8000-000000000005', 2,
'Your soil test shows pH 4.8. What should you do?',
'["Apply agricultural lime 2-3 months before planting", "Apply more urea immediately", "Do nothing — pH does not matter", "Flood the field"]',
0,
$$At pH 4.8, phosphorus locks up and aluminium toxicity stunts roots. Lime (1–2 t/ha) applied months before planting raises pH so fertilizer can actually work.$$),
('c0000000-0000-4000-8000-000000000023', 'b0000000-0000-4000-8000-000000000005', 3,
'Why must poultry manure be composted before use and applied at half the cattle-manure rate?',
'["It is very high in nitrogen and raw manure burns crops", "It has no nutrients", "It attracts earthworms", "Composting is just tradition"]',
0,
$$Poultry manure is nitrogen-rich; raw it scorches plants and carries weed seeds. Composting stabilises it, and the lower rate prevents nitrogen burn.$$),
('c0000000-0000-4000-8000-000000000024', 'b0000000-0000-4000-8000-000000000005', 4,
'According to the 4Rs, where should fertilizer be placed?',
'["Banded 5-8 cm beside and below the seed", "Directly touching the seed", "Broadcast on dry soil surface", "Thrown into the air"]',
0,
$$Banding beside and below the seed puts nutrients in the root zone. Contact with seed burns it; surface broadcasting loses nitrogen to the air.$$),
('c0000000-0000-4000-8000-000000000025', 'b0000000-0000-4000-8000-000000000005', 5,
'Why should you never burn crop residues?',
'["Burning destroys organic matter and kills soil life built over a season", "Smoke is illegal everywhere", "Ash has no value", "Burning is too much work"]',
0,
$$Each burning destroys organic matter, kills beneficial soil organisms and wastes nutrients. Mulching or composting residues instead builds fertility season after season.$$)
on conflict (id) do nothing;

-- ================= COURSE 6: Irrigation Systems =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000006', 'Irrigation Systems', 'irrigation-systems',
'Beat the dry season: choose the right irrigation method, size your water source, schedule watering like a pro and maintain your system.',
'Crops', 'intermediate', '💧', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000006', 1, 'Choosing an Irrigation Method',
$$Rain-fed farming gives you one season; irrigation gives you two or three — and dry-season prices are often double rainy-season prices. The method you choose depends on your water source, crop, land shape and budget.

Surface/furrow irrigation is cheapest: water flows by gravity down furrows between ridges. It suits level land and row crops like maize and vegetables, but wastes the most water (40–50% efficiency) and needs careful levelling. Sprinkler systems (including simple rain-hose kits) spray water over the crop — good for vegetables on 0.5–2 hectares, about 60–75% efficient, with kits starting around ₦150,000–₦400,000 per hectare.

Drip irrigation is the precision tool: water drips at each plant's roots through emitters, 85–95% efficient, cutting water and fertilizer use dramatically. A basic drip kit for half a hectare costs roughly ₦300,000–₦600,000 but pays back fast on high-value vegetables like tomato, pepper and cucumber. It also lets you fertigate — feed fertilizer through the water for perfect timing.

Match method to reality: a shallow well with a small pump cannot feed sprinklers across 5 hectares, but it can drip-irrigate half a hectare of pepper profitably. Start with the area your water source can genuinely support in the driest month (March/April), not the average month. And remember: the cheapest system that waters reliably beats the fancy system you cannot maintain.$$,
10),
('d0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000006', 2, 'Water Sources and Pumping',
$$Your irrigation is only as reliable as your water source in March. Assess sources honestly: boreholes give the most reliable supply but cost ₦800,000–₦2,500,000 to drill depending on depth and location; shallow wells are cheaper (₦150,000–₦400,000) but may dry up at the critical moment; rivers and streams are free but seasonal and sometimes contested; dams and reservoirs suit larger schemes.

Size the pump to the job, not to your ambition. A 2–3 HP petrol pump (₦120,000–₦250,000) lifts enough for 1–2 hectares of vegetables; a 5.5 HP pump handles bigger areas. Solar pumps cost more upfront (₦500,000–₦1,500,000 for a complete 1–2 HP equivalent setup) but the "fuel" is free forever — for a farm you will irrigate for years, solar often wins on total cost. Whatever the power source, protect the pump: a locked housing, no dry-running (it burns seals in minutes), and clean fuel and oil changes.

Water quality checks are quick and prevent disasters: very salty water (white crust on soil surface) damages crops — get it tested if you suspect salinity; muddy water clogs drip emitters, so always filter (a simple disc or screen filter, ₦15,000–₦40,000) before drip lines; and never irrigate vegetables with visibly polluted water — contamination ruins market trust and can make people sick.

Practical rule: measure your source's flow in the driest month. Time how long it takes to fill a 20-litre bucket. If your pump cannot refill what a day's irrigation uses, shrink the irrigated area until the maths balances.$$,
12),
('d0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000006', 3, 'Scheduling: When and How Much to Water',
$$Most irrigators either drown their crops or starve them. The skill is giving the right amount at the right time — and crops tell you what they need if you know the signs and the growth stages.

The feel method costs nothing: squeeze soil from the root zone (10–15 cm deep). If it forms a ball that holds, moisture is adequate; if it crumbles and will not form a ball, irrigate; if water squeezes out, you overdid it. Check in the morning, because afternoon heat deceives.

Match water to growth stage — this is where yield is won. Germination and early growth need light, frequent water (never let the seedbed dry). Flowering and fruit/grain filling are the critical window: water stress here cuts yield hardest — a tomato plant short of water at flowering drops its flowers, and maize stressed at silking loses kernels permanently. Near maturity, reduce water: too much late water on onions delays curing, cracks tomato skins and dilutes melon sweetness.

As a working guide for vegetables in the dry season: 4–6 mm per day (that is 40,000–60,000 litres per hectare per day) split into morning and late-afternoon applications. Water early morning or evening — midday watering loses up to 30% to evaporation. Mulch under drip lines and you can cut water use by a third while suppressing weeds. Keep a simple log: date, hours run, crop stage. Within one season you will know your farm's exact thirst.$$,
12),
('d0000000-0000-4000-8000-000000000024', 'a0000000-0000-4000-8000-000000000006', 4, 'Maintenance and Troubleshooting',
$$An irrigation system is like a motorcycle: small regular care prevents big expensive breakdowns. Build maintenance into your weekly routine, not your emergency list.

For drip systems, flush lines monthly: open the end caps and run water until it flows clear — sediment is the number one emitter killer. Check filters weekly in the dry season and clean them; a clogged filter starves the whole block. Walk the lines and look for gushing joints (wasted water, dry plants downstream) and dry emitters (poke clear with a thin wire, never enlarge the hole). At season end, drain and coil lines out of the sun — UV destroys plastic fast.

For pumps: change engine oil every 50–75 running hours, clean the air filter weekly in dusty conditions, never run the tank dry of fuel under load, and store petrol pumps drained of fuel if idle for months. For sprinklers: check for worn nozzles (uneven circles of wet and dry), leaking risers and correct overlap — sprinklers should overlap about 50% for even coverage.

Troubleshooting logic: whole system weak? Check the source level and the filter first — 80% of "pump problems" are empty wells or clogged filters. One section dry? Look for a crushed pipe or closed valve. Plants wilting despite watering? Check that water reaches the root zone, not just the surface — surface wet with dry roots is classic under-irrigation. Keep spare emitters, joiners, filters and a roll of tape on the farm; a ₦5,000 spares box saves crops worth a hundred times more.$$,
10)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000006', 'Irrigation Systems Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000026', 'b0000000-0000-4000-8000-000000000006', 1,
'Which irrigation method is most water-efficient?',
'["Drip irrigation at 85-95% efficiency", "Furrow irrigation", "Flood irrigation", "Watering with a bucket randomly"]',
0,
$$Drip delivers water directly to roots at 85–95% efficiency versus 40–50% for furrow. It also enables fertigation — feeding through the water.$$),
('c0000000-0000-4000-8000-000000000027', 'b0000000-0000-4000-8000-000000000006', 2,
'When sizing your irrigated area, which month''s water supply matters most?',
'["The driest month (March/April)", "The wettest month", "An average month", "It does not matter"]',
0,
$$Size for the driest month. An area your source cannot sustain in March is an area of dead crops — measure flow then and balance the maths.$$),
('c0000000-0000-4000-8000-000000000028', 'b0000000-0000-4000-8000-000000000006', 3,
'At which growth stage does water stress cut yield hardest?',
'["Flowering and fruit/grain filling", "After harvest", "During land preparation", "All stages are equally sensitive"]',
0,
$$Flowering and grain/fruit filling are the critical window — tomato drops flowers, maize loses kernels permanently. Protect water most at this stage.$$),
('c0000000-0000-4000-8000-000000000029', 'b0000000-0000-4000-8000-000000000006', 4,
'Using the feel method, when should you irrigate?',
'["When root-zone soil crumbles and will not form a ball", "When water squeezes out of the soil", "Every hour on schedule", "Only when leaves turn brown"]',
0,
$$Squeeze soil from 10–15 cm: ball holds = adequate; crumbles = irrigate; water squeezes out = overwatered. Check in the morning for a true reading.$$),
('c0000000-0000-4000-8000-000000000030', 'b0000000-0000-4000-8000-000000000006', 5,
'Your whole drip system suddenly runs weak. What do you check FIRST?',
'["Water source level and the filter", "Buy a new pump immediately", "Dig up all the pipes", "Add more fertilizer"]',
0,
$$80% of "pump problems" are empty wells or clogged filters. Check the cheap, common causes first before spending on a new pump.$$)
on conflict (id) do nothing;

-- ================= COURSE 7: Pest & Disease Control =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000007', 'Pest & Disease Control', 'pest-control',
'Protect your harvest: identify major pests and diseases, scout correctly, and apply integrated control — chemicals only as the last resort.',
'Crops', 'intermediate', '🐛', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000025', 'a0000000-0000-4000-8000-000000000007', 1, 'Know Your Enemy: Major Pests and Diseases',
$$You cannot fight what you cannot name. Learn the big attackers of Nigeria's main crops and their signatures, because early correct identification saves both crop and cash.

Fall armyworm is maize's number one enemy: ragged holes in leaves, sawdust-like frass in the whorl, and the caterpillar's inverted-Y marking on its head. Stem borers tunnel into maize and rice stems causing "dead hearts" — the central shoot dies and pulls out easily. For cassava, watch for cassava mosaic disease (yellow mosaic patterns on leaves, stunted plants — spread by whiteflies, no cure) and cassava mealybug (white cottony clusters). In vegetables, fruit flies (maggots inside fruits), aphids (clusters under leaves, sticky honeydew) and bacterial wilt (sudden wilting despite wet soil — pull the plant, do not cure it) dominate.

Diseases split into three families: fungal (spots, blights, rusts, mildews — thrive in wet, crowded conditions), bacterial (wilts, rots with foul smell — spread by water splash and tools), and viral (mosaic patterns, stunting — spread by sucking insects, no cure, control the vector). The family decides the weapon: fungicides work on fungi, nothing cures viruses.

Practical skill: build a pest diary with phone photos — date, crop, stage, symptoms, close-up of the culprit. Within a season you will recognise every regular attacker on sight, and when you need help, a clear photo gets you an accurate diagnosis from an extension officer instead of a guess. Misidentification is the most expensive mistake in pest control: spraying insecticide on a virus problem wastes money and poisons beneficial insects.$$,
12),
('d0000000-0000-4000-8000-000000000026', 'a0000000-0000-4000-8000-000000000007', 2, 'Scouting and Economic Thresholds',
$$Professionals do not spray on a calendar — they scout and spray only when pest numbers justify the cost. This single habit can cut your pesticide bill in half.

Scout weekly from emergence. Walk the field in a W or zigzag pattern and check 20–30 plants at fixed points (never just the edges — pests cluster at borders and deceive). For each plant record: pest present? how many? damage level? natural enemies visible (ladybirds, spiders, wasps)? Five minutes per point is enough. Do it early morning when insects are sluggish and easy to count.

Then apply the economic threshold — the pest level where control costs less than the damage. Examples: fall armyworm — act when 20% of young maize plants show fresh whorl damage; aphids on vegetables — act when colonies cover growing tips and honeydew appears; stem borers — act at first dead hearts in young rice/maize. Below threshold, let natural enemies work — they are free labour. Above threshold, act fast, because pest populations explode exponentially, not gradually.

Keep the records in your farm notebook: date, pest, count, action taken. After two seasons you will know your farm's pest calendar — when armyworm arrives, when whitefly peaks — and you can prepare instead of react. Scouting also catches problems chemicals cannot fix: nutrient deficiencies, water stress and herbicide damage all mimic pest symptoms, and spraying them is pure loss. The scout's question is always: is this really a pest, and are there enough of them to pay for the spray?$$,
10),
('d0000000-0000-4000-8000-000000000027', 'a0000000-0000-4000-8000-000000000007', 3, 'Integrated Pest Management (IPM)',
$$Integrated Pest Management means using every sensible weapon in the right order, with chemicals last — not first. It is cheaper, safer and more durable than spray-only farming, because pests evolve resistance to chemicals but not to a whole system.

Layer one is cultural control — free and powerful. Crop rotation breaks pest cycles (never follow tomato with pepper — same family, same pests); plant resistant varieties (ask for TMS cassava varieties against mosaic disease, or armyworm-tolerant maize); destroy crop residues after harvest to deny pests their dry-season home; plant early so the crop escapes peak pest pressure; and space correctly — crowded, humid canopies are disease factories.

Layer two is biological and physical: conserve natural enemies by avoiding broad-spectrum sprays (one ladybird eats 5,000 aphids in its lifetime — free); use neem seed extract (50 g crushed neem seed per litre of water, soaked overnight, sprayed in the evening) against soft-bodied insects; set pheromone or sticky traps to monitor and mass-trap; handpick large caterpillars on small plots — genuinely effective.

Layer three, only when thresholds are breached, is chemical — used surgically. Choose selective products, rotate chemical classes to delay resistance, spray in the cool evening (less drift, less harm to bees), and always observe the pre-harvest interval on the label (often 7–21 days) — harvesting early poisons your customers and destroys market trust. IPM is not anti-chemical; it is pro-profit: every unnecessary spray is money burned and enemies killed.$$,
12),
('d0000000-0000-4000-8000-000000000028', 'a0000000-0000-4000-8000-000000000007', 4, 'Safe Pesticide Use and Storage',
$$Pesticides are poisons that happen to kill pests — handle them with that respect, every single time. Most pesticide harm to Nigerian farmers comes not from the chemical itself but from careless handling.

Buy right: only sealed, labelled products from licensed agro-dealers; check the expiry date and NAFDAC registration number; never buy decanted chemicals in soft-drink bottles — that is how children get poisoned. Read the label before opening: it tells you the target pest, the dose, the safety gear and the pre-harvest interval. The label is the law and the manual in one.

Protect yourself: long sleeves, trousers, boots, gloves, and a nose/mouth mask at minimum — a full face shield and overalls for mixing concentrates. Mix at the recommended dose — doubling the dose does not double the kill, it doubles the cost, the resistance and the residue. Spray with the wind at your back, never into it; never eat, drink or smoke while spraying; wash hands and face immediately after, shower and change clothes before touching family or food.

Store locked, high and dry, away from food, feed, children and animals — a padlocked metal box costs little and prevents tragedies. Triple-rinse empty containers, puncture them so they cannot be reused, and dispose through agro-dealer take-back where available — never reuse pesticide containers for water or food. Keep a poisoning response plan: the product label has first-aid steps; save your nearest hospital and poison-control number in your phone today. Safe handling is not fear — it is professionalism.$$,
10)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000007', 'Pest & Disease Control Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000031', 'b0000000-0000-4000-8000-000000000007', 1,
'What is the signature sign of fall armyworm in maize?',
'["Ragged leaf holes with sawdust-like frass in the whorl", "Yellow mosaic patterns on leaves", "White cottony clusters on stems", "Swollen roots"]',
0,
$$Armyworm caterpillars chew ragged holes and leave sawdust-like droppings (frass) in the leaf whorl, with an inverted-Y on the head — unmistakable once seen.$$),
('c0000000-0000-4000-8000-000000000032', 'b0000000-0000-4000-8000-000000000007', 2,
'What is an economic threshold in pest control?',
'["The pest level where spraying costs less than the damage", "The maximum pesticide dose allowed", "The price of pesticides in the market", "The number of farm workers needed"]',
0,
$$The threshold (e.g. 20% of young maize plants with fresh whorl damage) is the point where control pays. Below it, let natural enemies work for free.$$),
('c0000000-0000-4000-8000-000000000033', 'b0000000-0000-4000-8000-000000000007', 3,
'In IPM, where do chemical pesticides belong?',
'["As the last resort, used surgically when thresholds are breached", "As the first and only control method", "Sprayed weekly on a fixed calendar", "Mixed with every irrigation"]',
0,
$$IPM layers cultural, biological and physical controls first; chemicals come last, targeted and rotated. This cuts costs, preserves natural enemies and delays resistance.$$),
('c0000000-0000-4000-8000-000000000034', 'b0000000-0000-4000-8000-000000000007', 4,
'Why is crop rotation a powerful pest control tool?',
'["It breaks pest and disease cycles by removing their host", "It makes the soil harder", "It confuses the farmer", "Rotation has no pest benefit"]',
0,
$$Most pests specialise in crop families. Rotating (never tomato after pepper) starves them of hosts and breaks their life cycles — free control.$$),
('c0000000-0000-4000-8000-000000000035', 'b0000000-0000-4000-8000-000000000007', 5,
'What is the correct way to handle empty pesticide containers?',
'["Triple-rinse, puncture so they cannot be reused, and dispose safely", "Wash and reuse for drinking water", "Leave them in the field", "Give them to children as toys"]',
0,
$$Rinsed, punctured containers cannot be reused for food or water — the commonest route of accidental poisoning. Never reuse pesticide containers for anything consumable.$$)
on conflict (id) do nothing;

-- ================= COURSE 8: Organic Agriculture =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000008', 'Organic Agriculture', 'organic-agriculture',
'Farm without synthetic chemicals: soil-first fertility, natural pest control, compost systems and how to earn premium organic prices.',
'Sustainability', 'intermediate', '🌿', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000029', 'a0000000-0000-4000-8000-000000000008', 1, 'Principles of Organic Farming',
$$Organic farming is not "farming without chemicals" — it is farming with a system: feed the soil, and the soil feeds the crop. The four international principles are health, ecology, fairness and care, but on your farm they translate into five working rules.

Rule one: no synthetic fertilizers, pesticides or herbicides — ever. Rule two: build soil organic matter relentlessly through compost, manure, cover crops and mulch, because in organic systems the soil is your fertilizer factory. Rule three: prevent problems instead of curing them — resistant varieties, rotation, biodiversity and timing do the heavy lifting. Rule four: recycle everything — crop residues, animal manure and kitchen waste all return to the farm. Rule five: keep records proving it, because premium prices require proof.

Be honest about the trade-offs. Yields often dip 10–20% in the first 2–3 transition years as the soil biology rebuilds — plan for it financially. Labour rises: hand weeding replaces herbicides, composting replaces bag fertilizer. But input costs collapse — no ₦40,000 bags of NPK — and organic produce commands 20–50% premiums in urban markets, from health-conscious buyers, restaurants and exporters.

Start the transition on part of your farm, not all of it: convert one plot fully while the rest funds you. Most certification schemes require 2–3 years of documented chemical-free management before produce can be sold as certified organic. During transition, sell as "chemical-free" or "naturally grown" — honest labels that still earn trust and better prices while you build the full record.$$,
10),
('d0000000-0000-4000-8000-000000000030', 'a0000000-0000-4000-8000-000000000008', 2, 'Building Fertility Without Synthetics',
$$In organic systems, fertility comes from biology, not bags. Your job is to feed the soil organisms that feed your crops — and they accept payment in organic matter, not cash.

Compost is your NPK factory. Scale up the heap method: for one hectare, aim for 5–10 tonnes of finished compost per season. Layer greens (fresh plant material, manure), browns (dry leaves, straw, sawdust-free wood shavings) and soil, keep moist, turn every 2–3 weeks. Enrich it: add wood ash for potassium, crushed bones or fish waste for phosphorus, and poultry manure for nitrogen punch. Finished compost is dark, crumbly and smells like forest floor — if it smells bad, it needs turning and air.

Green manures are living fertilizer: sow mucuna, cowpea or centrosema, let them grow 8–12 weeks, then slash and incorporate before planting your main crop. Legumes fix 50–150 kg of nitrogen per hectare from the air — free nitrogen no bag can match. A mucuna fallow can double the following maize yield on depleted soil.

Animal manures close the loop: integrate poultry, goats or cattle so their waste becomes your fertility. One hundred layers produce roughly 4 tonnes of manure yearly — composted, that fertilizes a hectare generously. Add rock phosphate (₦8,000–₦15,000 per 50 kg) where soils test low in phosphorus — it is natural and allowed in organic systems, releasing slowly over years. The organic farmer's question is never "which bag?" but "which biology am I feeding today?"$$,
12),
('d0000000-0000-4000-8000-000000000031', 'a0000000-0000-4000-8000-000000000008', 3, 'Natural Pest, Disease and Weed Control',
$$Without synthetic pesticides, your defence is diversity, timing and natural weapons — and it works, because nature controlled pests for millions of years before chemistry.

Start with the farm's immune system: diversity. Intercrop (maize with cowpea, okra with basil), keep flowering borders that feed beneficial insects, and never plant vast single-crop blocks that invite epidemics. Rotate strictly — the same family never follows itself. Plant resistant and tolerant varieties first; genetics is the cheapest pesticide ever invented.

Your spray cabinet becomes a kitchen: neem seed extract (50 g/litre, soaked overnight) against aphids, whiteflies and caterpillars; garlic-chilli-pepper spray for repelling chewing pests; wood ash dusted on vegetable leaves against flea beetles; Bacillus thuringiensis (Bt), a natural bacterium, against caterpillars including armyworm — it kills only caterpillars, sparing bees and ladybirds. Spray in the evening to protect pollinators and slow UV breakdown.

Weeds without herbicides demand strategy, not just sweat: mulch 8–10 cm thick (grass, leaves, wood chips) smothers most weeds and feeds soil; stale seedbed technique — prepare the bed, let weeds germinate, hoe them off, then plant; dense planting and quick cover crops shade weeds out; and a sharp hoe at the white-thread stage (just-germinated weeds) kills ten times more weeds per hour than tackling established ones. Accept some imperfection: organic fields are not sterile, and a few weeds feeding beneficial insects is a trade, not a failure.$$,
12),
('d0000000-0000-4000-8000-000000000032', 'a0000000-0000-4000-8000-000000000008', 4, 'Certification and Selling Organic at Premium Prices',
$$The premium is where organic farming pays — but only if buyers believe you. Trust is the product; the vegetables are just the vehicle.

Start with honest direct marketing while you build records: sell at farm gate, to neighbours, on WhatsApp groups and at weekend markets as "naturally grown, no synthetic chemicals". Document everything with photos — your compost heaps, your mulch, your neem spraying. Urban health-conscious buyers in Lagos, Abuja and Port Harcourt pay 20–50% premiums for produce they trust, and a photo trail builds that trust faster than any claim.

For formal certification in Nigeria, options include local organic associations and international bodies operating locally. Expect 2–3 years of documented chemical-free management, annual inspections and fees — worthwhile only when your volumes and buyers justify it. Group certification through a farmer cooperative splits costs and is the realistic path for smallholders.

Price it properly: calculate your true costs (higher labour, lower transition yields) and set prices that sustain you — never compete with conventional produce on price; compete on trust, freshness and story. Package simply but cleanly: washed, sorted, labelled with your farm name and phone number. Every pack is an advertisement. Build standing orders with restaurants, hotels, schools and "clean food" shops — regular buyers beat market-day gambling. And keep the golden rule of premium markets: consistency. A buyer who gets quality every week for a year becomes your bank — miss deliveries twice and you are back to the open market.$$,
10)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000008', 'Organic Agriculture Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000036', 'b0000000-0000-4000-8000-000000000008', 1,
'What is the core idea of organic farming?',
'["Feed the soil with organic matter so the soil feeds the crop", "Simply avoid all farm work", "Use only expensive imported inputs", "Grow crops without any planning"]',
0,
$$Organic farming is a system: compost, manure, cover crops and mulch feed soil biology, which in turn feeds crops. It is method, not absence of method.$$),
('c0000000-0000-4000-8000-000000000037', 'b0000000-0000-4000-8000-000000000008', 2,
'How much nitrogen can legume green manures fix per hectare?',
'["50-150 kg from the air", "Zero — legumes fix nothing", "About 1 kg", "10,000 kg"]',
0,
$$Legumes like mucuna and cowpea fix 50–150 kg N/ha from the atmosphere — free nitrogen that can double following maize yields on depleted soil.$$),
('c0000000-0000-4000-8000-000000000038', 'b0000000-0000-4000-8000-000000000008', 3,
'What makes Bt (Bacillus thuringiensis) valuable in organic pest control?',
'["It kills only caterpillars, sparing bees and beneficial insects", "It kills every living thing", "It fertilizes the soil", "It works as a herbicide"]',
0,
$$Bt is a natural bacterium lethal to caterpillars (including armyworm) but harmless to bees, ladybirds and humans — surgical biological control.$$),
('c0000000-0000-4000-8000-000000000039', 'b0000000-0000-4000-8000-000000000008', 4,
'What is the stale seedbed technique for weed control?',
'["Prepare the bed, let weeds germinate, hoe them off, then plant", "Plant seeds while the soil is stale", "Never prepare beds in advance", "Burn the field every week"]',
0,
$$The stale seedbed flushes out the first weed generation before your crop is in the ground — each hoeing at the white-thread stage kills far more weeds per hour.$$),
('c0000000-0000-4000-8000-000000000040', 'b0000000-0000-4000-8000-000000000008', 5,
'How long does formal organic certification typically require of documented chemical-free management?',
'["2-3 years", "2-3 days", "50 years", "No documentation is needed"]',
0,
$$Certification requires 2–3 years of documented chemical-free management plus inspections. During transition, honest "naturally grown" direct marketing still earns premiums.$$)
on conflict (id) do nothing;

-- ================= COURSE 9: Agricultural Marketing =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000009', 'Agricultural Marketing', 'agric-marketing',
'Stop selling at a loss: find buyers before harvest, price with confidence, negotiate like a pro and use digital channels to reach better markets.',
'Business', 'beginner', '🏪', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000033', 'a0000000-0000-4000-8000-000000000009', 1, 'Know Your Market Before You Plant',
$$The most profitable farming decision is made before planting: choosing what to grow based on who will buy it. Farmers who plant first and look for buyers later are price-takers — they accept whatever is offered at harvest when everyone else is also selling.

Do market research like a trader. Visit 2–3 markets in your area and record: which products move fast, current prices per unit (per kg, per basket, per crate), where supply comes from, and what quality buyers prefer. Ask at least five traders: "If I bring you 50 bags of X in December, what will you pay?" Their answers are your business plan. Repeat this for different seasons — tomato at ₦500/kg in the rainy season can hit ₦1,500/kg in the dry season. That gap is your profit strategy.

Identify your buyer types and what each values: open-market traders want volume and low price; retailers and mama-put operators want consistent supply; processors (e.g. tomato paste makers, feed millers) want bulk and contracts; institutions (schools, hospitals, hotels) want reliability and receipts; direct consumers pay the highest prices but need marketing effort. One farm can serve several — 60% to a contracted processor for safety, 40% direct for margin.

Write a one-page market plan before each season: crop, expected quantity, target buyers (names and phone numbers), expected price range, and transport cost to each buyer. A farmer with buyers' numbers in his phone before planting sleeps well at harvest.$$,
10),
('d0000000-0000-4000-8000-000000000034', 'a0000000-0000-4000-8000-000000000009', 2, 'Pricing: Cost It Before You Price It',
$$You cannot price profitably if you do not know your cost. Most farmers guess — and guessing is why "we harvested plenty but made nothing" is such a common story.

Cost your production per unit. Add up everything for one season: land preparation, seeds, fertilizer, pesticides, labour (including your own — value it!), irrigation, transport to market. Divide by expected output. Example: ₦350,000 total cost to produce 2 tonnes of maize = ₦175/kg cost. If the market offers ₦150/kg, you are losing ₦25 on every kilo — better to know this before harvest so you can store, process or find another buyer instead of discovering it after.

Then price with strategy, not panic. Know your floor (your cost — never sell below it unless produce will rot), know the market range (check 3+ buyers), and know your edge (better quality, sorting, packaging, reliability). Graded and sorted produce earns 15–30% more than mixed lots — an hour of sorting tomatoes by size and ripeness is among the highest-paid hours on a farm.

Negotiate from strength: never sell to the first buyer at the farm gate out of desperation; get two competing offers; sell in the morning when produce is fresh and buyers are keen; and for perishables, have a walk-away alternative (a second buyer, processing option, or storage). Keep a price diary — date, buyer, quantity, price — and within a year you will know exactly when your crop peaks in price, which is worth more than any single negotiation trick.$$,
12),
('d0000000-0000-4000-8000-000000000035', 'a0000000-0000-4000-8000-000000000009', 3, 'Selling Channels: From Farm Gate to Digital',
$$Where you sell decides how much you keep. Each channel has a trade-off between price, volume and effort — smart farmers mix them.

Farm-gate sales are easiest but pay least: buyers come to you, but they know you have no transport alternative and price accordingly. Village and town markets pay better but cost transport and time — go on peak market days, arrive early, display attractively. Urban markets (Mile 12 Lagos, Bodija Ibadan, Dei-Dei Abuja) pay the most for quality but demand volume, consistency and thick skin for negotiation.

Contracts and aggregation change the game: supply agreements with processors, schools or restaurants lock in price and volume before you plant. Farmer cooperatives bulk members' produce to fill trucks, cutting per-bag transport cost and gaining bargaining power — a lone farmer with 10 bags is a beggar; twenty farmers with 200 bags are a supplier.

Digital channels are the new leverage: WhatsApp broadcast lists of your harvest (photos + price + location) reach hundreds of buyers free; Facebook and Instagram pages for your farm build a brand; and platforms like AgriSphere's marketplace put your produce before buyers beyond your village. Take clear photos, state grade, quantity and price upfront, respond fast, and deliver exactly what you promised — online trust compounds. Start with one digital channel, post consistently every harvest, and let reputation do the selling.$$,
10),
('d0000000-0000-4000-8000-000000000036', 'a0000000-0000-4000-8000-000000000009', 4, 'Value Addition and Beating the Glut',
$$Everyone harvests at the same time — that is why prices crash at harvest and soar months later. The farmers who escape the glut either store, process or time their production differently.

Simple processing multiplies value: fresh tomato at ₦300/kg becomes dried tomato at ₦2,500+/kg equivalent; fresh cassava at ₦40,000/tonne becomes garri at ₦150,000+/tonne equivalent; fresh catfish at ₦2,500/kg becomes smoked fish keeping for weeks at premium prices. You do not need a factory — sun drying, a simple smoking kiln (₦50,000–₦150,000) or a manual garri press starts a processing line.

Storage is arbitrage: maize bought or held at ₦150/kg in October often sells at ₦280–₦350/kg by March–May. Hermetic bags (₦1,500–₦3,000 each) or metal silos protect grain from weevils without chemicals for 6–12 months. The maths: 50 bags stored, gaining ₦100/kg on 5 tonnes = ₦500,000 extra, minus bag and handling costs. Only store what you can protect — rotten stored produce is worse than cheap sold produce.

Timing production beats the glut entirely: dry-season vegetables with irrigation, early-maturing varieties, or staggered planting so you harvest when others are not. It costs more to produce off-season, but prices often double or triple. Combine all three — time some production off-season, store the storable, process the perishable — and you stop being a victim of the harvest calendar and start trading it like the professionals do.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000009', 'Agricultural Marketing Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000041', 'b0000000-0000-4000-8000-000000000009', 1,
'What is the most profitable marketing decision a farmer makes?',
'["Choosing what to grow based on confirmed buyers, before planting", "Choosing the prettiest packaging", "Planting first and finding buyers at harvest", "Selling only to relatives"]',
0,
$$Planting to confirmed demand makes you a price-maker. Planting first and hunting buyers at harvest — when everyone sells — makes you a price-taker.$$),
('c0000000-0000-4000-8000-000000000042', 'b0000000-0000-4000-8000-000000000009', 2,
'Your maize cost ₦350,000 to produce 2 tonnes. What is your cost per kg?',
'["₦175/kg", "₦350/kg", "₦17.50/kg", "It cannot be calculated"]',
0,
$$₦350,000 ÷ 2,000 kg = ₦175/kg. This is your floor — selling below it means losing money on every kilo, so know it before harvest.$$),
('c0000000-0000-4000-8000-000000000043', 'b0000000-0000-4000-8000-000000000009', 3,
'Why do cooperatives get better prices than lone farmers?',
'["Bulked volume cuts transport cost per bag and increases bargaining power", "Buyers feel sorry for groups", "Cooperatives are exempt from markets", "They sell lower quality"]',
0,
$$Twenty farmers with 200 bags are a supplier; one farmer with 10 bags is a beggar. Bulking fills trucks cheaply and forces buyers to negotiate seriously.$$),
('c0000000-0000-4000-8000-000000000044', 'b0000000-0000-4000-8000-000000000009', 4,
'How much more can graded and sorted produce earn versus mixed lots?',
'["15-30% more", "Nothing — buyers do not care", "500% more", "It earns less"]',
0,
$$Sorting by size and ripeness signals quality and earns 15–30% premiums. An hour of sorting is among the highest-paid hours on a farm.$$),
('c0000000-0000-4000-8000-000000000045', 'b0000000-0000-4000-8000-000000000009', 5,
'What is the smartest response to harvest-time price crashes?',
'["Store the storable, process the perishable, time some production off-season", "Sell everything immediately at any price", "Abandon the harvest", "Stop farming"]',
0,
$$Escaping the glut means not selling raw at the worst moment: hermetic storage for grain, drying/smoking for perishables, and off-season production when prices double or triple.$$)
on conflict (id) do nothing;

-- ================= COURSE 10: Agribusiness Essentials =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000010', 'Agribusiness Essentials', 'agribusiness',
'Think like an entrepreneur: business models, planning, funding, managing people and scaling a farm into a real agricultural enterprise.',
'Business', 'advanced', '💼', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000037', 'a0000000-0000-4000-8000-000000000010', 1, 'From Farm to Agribusiness: The Mindset Shift',
$$A farm grows crops; an agribusiness grows profit — and the difference is entirely in how you think. The mindset shift has four parts, and every successful agricultural entrepreneur makes all four.

First, farm the market, not the land. The question changes from "what can I grow?" to "what will buyers pay well for, and can I produce it reliably?" Second, treat every season as a business cycle with a budget, targets and a review — not as a gamble on rain. Third, price your own labour: if the enterprise cannot pay you a wage and still profit, it is a hobby subsidised by your sweat. Fourth, think in systems — production, marketing, finance and people — because a brilliant crop with no buyer is as useless as a brilliant buyer with no crop.

Agribusiness models beyond primary production often profit more with less risk: input supply (agro-dealer shops earn steady margins yearly), aggregation and trading (buying from farmers, bulking, selling to processors), processing (garri, rice milling, feed milling — value addition captures the margin farmers give away), services (tractor hire, spraying services, soil testing), and agritech (platforms connecting farmers to markets, like this one).

Choose your lane honestly: what capital do you have, what skills, what network? A ₦500,000 starter cannot build a rice mill, but it can start a profitable vegetable trading or broiler business. Write a one-page business description: what you sell, to whom, why they will buy from you instead of others, and how money flows. If you cannot explain it on one page, you do not understand it yet — and neither will your money.$$,
10),
('d0000000-0000-4000-8000-000000000038', 'a0000000-0000-4000-8000-000000000010', 2, 'Business Planning and Enterprise Budgets',
$$A business plan is not a 40-page document for banks — it is a one-to-three-page tool that stops you from lying to yourself. Build it around numbers, because farming optimism is the leading cause of agricultural bankruptcy.

The enterprise budget is the heart: for one enterprise (e.g. 1 hectare of tomato, 500 broilers), list every cost — inputs, labour (valued!), transport, packaging, loan interest — then expected output × realistic price (use the lower end of the price range, not the dream). Gross margin = revenue minus variable costs. If the margin cannot survive a 20% price drop or a 20% yield drop, the enterprise is fragile — redesign it.

Then the cash flow: money timing kills more agribusinesses than low profit. Map month by month when cash goes out (land prep in March, feed every week) and when it comes in (harvest in July). The deepest negative point is your working-capital need — that is the loan or savings you must have arranged before the season, not during it. A profitable business that runs out of cash in May still dies in May.

Keep the plan live: review monthly against actuals. Variance analysis is just asking "we planned X, got Y — why?" every month and adjusting. Common killers to plan against: price crashes (have a second buyer and a processing option), input price spikes (buy early, buy in groups), labour shortages at peak (book workers in advance), and theft (budget security as a cost, not a surprise). A plan you review monthly beats a perfect plan you file away — the review is the plan.$$,
12),
('d0000000-0000-4000-8000-000000000039', 'a0000000-0000-4000-8000-000000000010', 3, 'Funding: Capital Without the Trap',
$$Every agribusiness needs capital, but the wrong capital kills faster than no capital. Understand your options cold before signing anything.

Self-funding (savings, retained profit) is slowest but safest — you answer to nobody and keep all profit. Family and friends' money is cheap but emotionally expensive; put even family loans in writing with clear terms, or harvest-season arguments will follow. Cooperatives and savings groups (adashi/ajo) suit small working capital with social accountability.

Bank and microfinance loans bring real money but real cost: agricultural loans in Nigeria run 15–30%+ annually from microfinance banks, lower from Bank of Agriculture or NIRSAL-backed facilities when you can access them. Before borrowing, answer three questions: will the enterprise's margin comfortably exceed the interest (borrow at 24% only for enterprises returning 50%+)? Can you service repayments from cash flow timing, not just total profit? And what is the collateral risk — never pledge the family land for a seasonal crop loan.

Government and development programmes (Anchor Borrowers-style schemes, state agricultural programmes, youth agri-grants) offer cheap capital but move slowly and demand paperwork — apply early, keep records immaculate, and never pay anyone "facilitation fees" for government loans; that is fraud. Investor and partnership money suits scale-ups with proven numbers — investors buy past performance, not ideas.

Golden rules: never borrow for an untested enterprise — pilot with your own small money first; match loan duration to the enterprise cycle (short loan for broilers, longer for orchards); and keep 10–15% of any loan untouched as an emergency buffer. Capital is a tool, not a rescue — borrow to scale what works, never to fund what merely hopes.$$,
12),
('d0000000-0000-4000-8000-000000000040', 'a0000000-0000-4000-8000-000000000010', 4, 'Managing People and Scaling Up',
$$Every agribusiness outgrows one pair of hands. How you hire, manage and scale decides whether growth builds wealth or just builds headaches.

Hire for reliability first, skill second — you can teach spraying technique, you cannot teach honesty. For casual labour, pay fair daily rates promptly (late pay is the fastest way to lose good workers at peak season), give clear instructions with a demonstration, and inspect work the same day. For permanent staff, define roles simply: who does what, who reports to whom, how performance is judged. A one-page job description prevents a hundred arguments.

Manage with systems, not shouting. Daily task lists, weekly 15-minute reviews, and simple incentives — a bonus for the team when targets are hit beats a raise you cannot sustain. Handle theft and dishonesty firmly and immediately; in farm businesses, unchecked small stealing becomes culture within a season. But also share the vision: workers who understand the goal (and benefit from hitting it) protect your farm like their own.

Scale in steps, never leaps. The rule: only expand what you have already made profitable at small scale. Profitable on 1 hectare? Go to 3 — not 20. Each scale-up tests your systems: can your labour management, cash flow and marketing handle 3x? Fix the cracks before the next jump, because problems scale faster than profits. Diversify enterprises for stability (crops + poultry + trading rarely all fail together) but not so far that nothing gets your full attention. And build assets that outlast seasons: customer lists, supplier relationships, your brand, trained staff, good records. Those are the real business — the crops are just this season's inventory.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000010', 'Agribusiness Essentials Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000046', 'b0000000-0000-4000-8000-000000000010', 1,
'What is the core mindset shift from farm to agribusiness?',
'["Farm the market, not the land — produce what buyers pay well for", "Grow whatever is easiest", "Avoid all records", "Never spend money"]',
0,
$$An agribusiness starts from buyer demand and works backward to production, with budgets, targets and reviews each cycle — not gambles on rain.$$),
('c0000000-0000-4000-8000-000000000047', 'b0000000-0000-4000-8000-000000000010', 2,
'What is gross margin in an enterprise budget?',
'["Revenue minus variable costs", "Total loans received", "The owner''s salary only", "Revenue plus all costs"]',
0,
$$Gross margin = expected revenue − all variable costs. If it cannot survive a 20% price or yield drop, the enterprise is fragile and needs redesign.$$),
('c0000000-0000-4000-8000-000000000048', 'b0000000-0000-4000-8000-000000000010', 3,
'Why does cash-flow timing kill profitable agribusinesses?',
'["Money goes out months before harvest income arrives, creating a working-capital gap", "Profit is impossible in farming", "Banks steal the money", "Cash flow does not matter"]',
0,
$$Costs hit in March, income in July — the deepest negative point is your working-capital need. A profitable business that runs dry in May still dies in May.$$),
('c0000000-0000-4000-8000-000000000049', 'b0000000-0000-4000-8000-000000000010', 4,
'When is it safe to borrow for an agribusiness?',
'["To scale an enterprise already proven profitable at small scale", "For any new idea without testing", "To fund hope when nothing works yet", "Borrowing is never safe"]',
0,
$$Borrow to scale what works — piloted with your own money first, margin comfortably above interest, repayments matched to cash-flow timing. Never borrow to fund untested hope.$$),
('c0000000-0000-4000-8000-000000000050', 'b0000000-0000-4000-8000-000000000010', 5,
'What is the golden rule of scaling up?',
'["Only expand what is already profitable at small scale, in steps", "Expand 20x as fast as possible", "Scale before testing anything", "Borrow maximally then expand"]',
0,
$$Profitable on 1 ha → try 3 ha, not 20. Each jump tests labour, cash flow and marketing systems — problems scale faster than profits, so fix cracks between jumps.$$)
on conflict (id) do nothing;

-- ================= COURSE 11: Farm Finance & Records =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000011', 'Farm Finance & Records', 'farm-finance',
'Master the money side: farm record systems, enterprise budgets, profit analysis, cash flow and making numbers drive every decision.',
'Business', 'advanced', '🧾', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000041', 'a0000000-0000-4000-8000-000000000011', 1, 'The Record System: Your Farm''s Memory',
$$Your memory lies; your records do not. Every profitable farm runs on written records, and the system can be as simple as three exercise books — what matters is consistency, not sophistication.

Book one: the daily diary. Date, weather, activity done, inputs used (with quantities and costs), labour hired (names, days, pay). Ten lines a day. Book two: the cash book. Every naira in and out, dated, with what it was for — two columns, money in and money out, balanced weekly. Book three: the enterprise file — one page per enterprise per season holding its full budget, yields, sales and final profit. A phone camera backs it all up: photograph receipts before the ink fades.

Record four things without fail: all costs (including your own labour valued at local rates — free labour is an accounting lie), all output (harvested, sold, consumed at home, lost — all of it), all sales (date, buyer, quantity, price), and all assets and debts (equipment, loans, money owed to you). Home-consumed produce counts as revenue at market price — otherwise enterprises that feed the family falsely look unprofitable.

Start today, not next season: buy the books this week (₦500 solves it) and write today's activities tonight. Review weekly — 15 minutes every Sunday asking "where did money go this week?" Within one season you will know your true costs per enterprise, and that knowledge alone typically finds 10–20% of profit hiding in waste you could not see before. Records are not bureaucracy; they are the headlights that let you drive the business at night.$$,
10),
('d0000000-0000-4000-8000-000000000042', 'a0000000-0000-4000-8000-000000000011', 2, 'Enterprise Budgets and Gross Margins',
$$The enterprise budget answers the only question that matters per venture: after paying every variable cost, what is left? Compute it per enterprise, per season, in this exact structure.

List variable costs — everything that changes with the size of the enterprise: seeds, fertilizer, pesticides, feed, day-old chicks, hired labour, fuel, transport, packaging. Example — 500 broilers: chicks ₦750,000 (at ₦1,500 each), feed ₦1,900,000, medication/vaccines ₦80,000, labour ₦150,000, miscellaneous ₦70,000 = ₦2,950,000 total variable cost.

Then gross revenue: 480 birds surviving × 2.2 kg × ₦3,000/kg = ₦3,168,000. Gross margin = ₦3,168,000 − ₦2,950,000 = ₦218,000. That is the enterprise's contribution before fixed costs (housing depreciation, your management time). Divide by the birds: ₦436 per bird. Now you can compare: does this beat 1 hectare of maize? Does it beat last season?

Use budgets three ways. Before the season: decide what to produce and how much — fund only enterprises with healthy margins at conservative prices. During: track actual spending against budget weekly; overspending caught in week 3 can be corrected, in week 10 it is history. After: compute the real margin and ask why it differed — price, yield or cost? That answer designs next season.

Benchmark ruthlessly: gross margin per hectare, per bird, per ₦1,000 invested. Kill enterprises that consistently lose, expand those that consistently win, and never let sentiment ("but we have always grown yam") override the numbers. The budget is not pessimism — it is the map.$$,
12),
('d0000000-0000-4000-8000-000000000043', 'a0000000-0000-4000-8000-000000000011', 3, 'Cash Flow and Working Capital',
$$Profit is an opinion; cash is a fact. A farm can be profitable on paper and still collapse because cash arrives months after bills fall due. Cash-flow management is scheduling money the way you schedule planting.

Build a monthly cash-flow table: rows for each month, columns for cash in (sales, loans received, other income) and cash out (inputs, labour, loan repayments, family needs). Start from your enterprise budgets and spread costs to the months they actually occur. The cumulative row reveals your danger zone — the month with the deepest negative balance is your maximum working-capital need.

Example: maize season — March land prep ₦120,000 out, April planting ₦180,000 out, May–June weeding and fertilizer ₦150,000 out, July harvest and sales ₦600,000 in. Deepest hole: −₦450,000 in June. You must have ₦450,000 of savings or credit arranged before March, or the season stalls mid-way — the classic half-weeded, unfertilized crop that yields nothing.

Manage the gap actively: negotiate input purchases early for discounts and stagger payments; sell some stored produce from last season in the lean months; schedule loan disbursements to land when costs hit, not months early (idle loan money gets spent); and keep family drawings disciplined in the hungry months — farm cash eaten in May is yield lost in July. Maintain a cash reserve target: at least one month of operating costs sitting untouched. Review the cash flow monthly against reality and reforecast — a cash-flow plan you update is a radar; one you file is wallpaper.$$,
12),
('d0000000-0000-4000-8000-000000000044', 'a0000000-0000-4000-8000-000000000011', 4, 'Profit Analysis and Financial Decisions',
$$At season end, turn records into decisions. Four analyses separate professional farm managers from hopeful ones.

First, whole-farm profit: total revenue from all enterprises minus total costs (variable + fixed + your valued labour + loan interest). If this is negative two seasons running, the farm as currently run is destroying wealth — restructure, do not repeat. Second, return on investment: profit ÷ total money invested. ₦500,000 profit on ₦2,000,000 invested is 25% — compare against the bank rate and against other enterprises competing for the same capital.

Third, break-even analysis: break-even price = total cost ÷ expected output. If your maize break-even is ₦175/kg and forward buyers offer ₦160, you know before harvest to store, process or switch buyers. Break-even yield works the same way when prices are fixed by contract. Fourth, partial budgeting for changes: switching from manual to tractor tillage? List added costs, added returns, reduced costs, reduced returns — adopt only if net change is positive. This four-line test prevents expensive "improvements" that lose money.

Use the numbers to decide: expand the enterprise with the best margin per naira invested; fix or drop the worst; price contracts from break-even up, never from hope down; and borrow only when projected ROI clearly exceeds the interest rate with margin for bad luck. Keep five years of season summaries in one file — trends reveal what single seasons hide: the "good" enterprise declining yearly, the costs creeping up silently. Numbers do not make decisions for you, but they stop you from making the same expensive mistake twice.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000011', 'Farm Finance & Records Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000051', 'b0000000-0000-4000-8000-000000000011', 1,
'What are the three essential farm record books?',
'["Daily diary, cash book, and enterprise file", "A novel, a dictionary and a Bible", "Only a cash book is needed", "Records are unnecessary"]',
0,
$$Daily diary (activities/inputs), cash book (every naira in/out) and enterprise file (per-venture budgets and results) together give complete farm memory.$$),
('c0000000-0000-4000-8000-000000000052', 'b0000000-0000-4000-8000-000000000011', 2,
'Why must you value your own labour in enterprise budgets?',
'["Unvalued family labour hides true costs and fakes profit", "It is required by law", "It increases taxes", "Labour has no value"]',
0,
$$Free labour is an accounting lie: it makes losing enterprises look profitable and leads to expanding work that does not actually pay.$$),
('c0000000-0000-4000-8000-000000000053', 'b0000000-0000-4000-8000-000000000011', 3,
'500 broilers: costs ₦2,950,000, revenue ₦3,168,000. What is the gross margin?',
'["₦218,000", "₦3,168,000", "₦6,118,000", "₦2,950,000"]',
0,
$$Gross margin = revenue − variable costs = ₦3,168,000 − ₦2,950,000 = ₦218,000 (₦436/bird) before fixed costs.$$),
('c0000000-0000-4000-8000-000000000054', 'b0000000-0000-4000-8000-000000000011', 4,
'Your cash-flow table shows the deepest negative balance is −₦450,000 in June. What does this mean?',
'["You need ₦450,000 of savings or credit arranged before the season", "You will make ₦450,000 profit in June", "June is the best month", "Cash flow tables are useless"]',
0,
$$The deepest hole is your maximum working-capital need. Without ₦450,000 available by June, the season stalls mid-way regardless of total profit.$$),
('c0000000-0000-4000-8000-000000000055', 'b0000000-0000-4000-8000-000000000011', 5,
'How is break-even price calculated?',
'["Total cost divided by expected output", "Total revenue times two", "A guess based on last year", "Whatever the buyer offers"]',
0,
$$Break-even price = total cost ÷ expected output. Knowing it before harvest tells you whether an offer is profit or loss — price from break-even up, never from hope down.$$)
on conflict (id) do nothing;

-- ================= COURSE 12: Post-Harvest Handling & Storage =================
insert into as_courses (id, title, slug, description, category, level, cover_emoji, is_published)
values ('a0000000-0000-4000-8000-000000000012', 'Post-Harvest Handling & Storage', 'post-harvest',
'Keep what you grew: harvest timing, drying, grading, hermetic storage and transport that cut losses and lift your selling price.',
'Crops', 'intermediate', '🏚️', true)
on conflict (id) do nothing;

insert into as_lessons (id, course_id, position, title, body_md, duration_min) values
('d0000000-0000-4000-8000-000000000045', 'a0000000-0000-4000-8000-000000000012', 1, 'Harvest Timing and Field Handling',
$$Up to 40% of Nigeria's harvest is lost after leaving the field — and most of it is lost in the first 48 hours through bad timing and rough handling. Harvest right and you have already protected half your profit.

Time it by maturity, not by the calendar. Maize: harvest when husks turn brown and kernels are hard — the black layer at the kernel base confirms physiological maturity; harvesting milky maize guarantees mould. Rice: when 80% of panicles turn golden-yellow; too early gives chalky grains, too late shatters grains onto the ground. Cassava: 9–12 months for most varieties (12–18 for late types) — overmature roots turn woody and fibrous. Vegetables: pick at the right stage daily — okra every 2 days (oversized okra is unsellable), tomatoes at breaker stage (first colour) for distant markets, full colour for local.

Harvest in the cool hours — early morning or late evening. Heat at harvest accelerates wilting, and sun on harvested tomatoes cooks them from the inside. Use clean, ventilated containers: baskets and crates, never sacks for delicate produce (sacks crush the bottom layers). Cut, do not pull: use knives or secateurs for fruits and vegetables — pulling tears stems and opens wounds for rot.

Field-sort immediately: separate the damaged, diseased and overripe from the good. One rotten tomato in a basket spreads rot to its neighbours within hours — the old saying "one bad apple" is plant pathology. Keep harvested produce shaded in the field and move it to shade or storage the same day. Every hour of delay in the sun is shelf life burned.$$,
12),
('d0000000-0000-4000-8000-000000000046', 'a0000000-0000-4000-8000-000000000012', 2, 'Drying and Moisture Control',
$$Moisture is the master variable of storage: too wet and grain rots, sprouts and grows aflatoxin; too dry and you lose saleable weight. Every grain farmer must master drying.

Target moisture contents: maize 13–14%, rice/paddy 13–14%, beans and cowpea 12–13%, groundnuts 8–10%. Above these, mould and insects thrive; aflatoxin — the liver-damaging poison from Aspergillus mould — grows on damp maize and groundnuts and has caused mass poisonings in Nigeria. Never store grain you have not dried to target, and never mix dry grain with damp grain.

Sun-drying done right: spread grain 3–5 cm thick on clean tarpaulins or concrete (never bare soil — it adds moisture and dirt), turn every 1–2 hours, and cover or gather at the first sign of rain — re-wetting dried grain restarts mould. Two to four sunny days usually suffices for maize. Test dryness without a meter: the bite test (hard grain cracks sharply between teeth), the salt test (dry salt mixed with grain stays dry and free-flowing if grain is dry enough), or best, a handheld moisture meter (₦25,000–₦60,000 — a cooperative can share one).

For cassava and vegetables, drying is processing: cassava chips dried to 12% moisture store for months and mill into flour; dried pepper, okra and leafy vegetables keep for the dry season when fresh prices triple. Dry on raised platforms for airflow, and finish with a short period in shade to equalise moisture. Properly dried produce is storable wealth — damp produce is a liability with a timer.$$,
12),
('d0000000-0000-4000-8000-000000000047', 'a0000000-0000-4000-8000-000000000012', 3, 'Grading, Packaging and Storage Structures',
$$Buyers pay for what they can see: uniform, clean, well-packed produce. Grading and packaging are the cheapest price-raisers in agriculture.

Grade simply into 2–3 classes: premium (uniform size, unblemished — top price), standard (minor blemishes — normal price), and processing grade (damaged but usable — sell to processors, never mix into premium lots). For grains, winnow and sieve out chaff, broken grains and stones — clean grain weighs honestly and mills better. Wash root and tuber crops lightly and dry before bagging; never bag wet produce.

Package for the journey: ventilated crates for tomatoes and fruits (stackable, no crushing), jute or woven sacks for grains, sealed bags for flour and garri. Label every package: product, grade, weight, your name and phone number. Labelled produce builds repeat buyers; anonymous produce is a commodity fighting on price alone.

For storage, match structure to crop and duration. Hermetic (airtight) bags — PICS bags at ₦1,500–₦3,000 each — kill weevils by suffocation without chemicals and keep grain 6–12 months; tie inner liners tightly with no air pockets. Metal silos (₦80,000–₦250,000 for 0.5–1 tonne) are the gold standard for multi-year use. Traditional rhombus and cribs work for maize cobs if well-ventilated and raised off the ground. Yam barns: shaded, ventilated, tubers not touching each other, inspected monthly — remove sprouting or rotting tubers immediately. Whatever the structure, the rules are constant: dry produce in, clean store, no leaks, inspect monthly, first-in-first-out.$$,
12),
('d0000000-0000-4000-8000-000000000048', 'a0000000-0000-4000-8000-000000000012', 4, 'Transport, Timing Sales and Cutting Losses',
$$The last mile decides the final price. Produce that travelled well arrives fresh and earns; produce that travelled badly arrives as a discount story.

Pack transport like a professional: load crates, not loose heaps — heaps crush the bottom 30%. Ventilate: never seal fresh produce in airtight sacks for long journeys (heat and CO2 build up and cook it). Travel at night or early morning for perishables; a tomato loaded at noon in April arrives half-cooked. Cushion with dry grass or paper between layers of delicate fruits. For long distances, share truck space through your cooperative — half-empty trucks are the most expensive transport per bag.

Time your sales with the price calendar you built in your marketing records: sell perishables fast at good quality premiums; store grains in hermetic bags for the 3–6 month price climb (maize ₦150/kg in October → ₦280–₦350/kg by March is typical); process what you cannot store. Never store what you cannot protect — inspect monthly and sell at the first sign of trouble rather than hoping.

Audit your losses yearly: weigh what you harvested, what you stored, what you sold. If post-harvest loss exceeds 10% for grains or 20% for perishables, find the leak — usually drying, storage pests or transport damage — and fix that one thing next season. Cutting loss from 30% to 10% on a 5-tonne maize harvest is an extra tonne sold — at ₦250,000+ value — with zero extra land or seed. The cheapest yield increase in farming is the harvest you stop losing.$$,
12)
on conflict (id) do nothing;

insert into as_quizzes (id, course_id, title)
values ('b0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000012', 'Post-Harvest Handling & Storage Quiz')
on conflict (id) do nothing;

insert into as_quiz_questions (id, quiz_id, position, question, options, correct_index, explanation) values
('c0000000-0000-4000-8000-000000000056', 'b0000000-0000-4000-8000-000000000012', 1,
'When is maize ready for harvest?',
'["When husks turn brown, kernels are hard, and a black layer forms at the kernel base", "When the plant is still green", "When kernels are milky", "Anytime after planting"]',
0,
$$The black layer at the kernel base marks physiological maturity. Harvesting milky maize guarantees mould; the brown-husk, hard-kernel, black-layer test is definitive.$$),
('c0000000-0000-4000-8000-000000000057', 'b0000000-0000-4000-8000-000000000012', 2,
'What is the safe storage moisture for maize?',
'["13-14%", "25%", "5%", "Moisture does not matter"]',
0,
$$Maize must dry to 13–14%. Wetter grain grows mould and aflatoxin — a liver poison behind mass poisonings; overdrying just loses saleable weight.$$),
('c0000000-0000-4000-8000-000000000058', 'b0000000-0000-4000-8000-000000000012', 3,
'How do hermetic (PICS) bags protect stored grain?',
'["They suffocate weevils by sealing out air — no chemicals needed", "They poison the insects", "They keep grain warm", "They are just colourful bags"]',
0,
$$Airtight sealing depletes oxygen so storage weevils suffocate — chemical-free protection for 6–12 months. Tie liners tightly with no air pockets.$$),
('c0000000-0000-4000-8000-000000000059', 'b0000000-0000-4000-8000-000000000012', 4,
'Why should one rotten tomato be removed from a basket immediately?',
'["Rot spreads to neighbouring fruits within hours", "It looks ugly in photos", "Rotten tomatoes are heavier", "There is no reason"]',
0,
$$Post-harvest rots are contagious — one infected fruit inoculates its neighbours within hours. Field-sorting out damaged produce protects the whole lot.$$),
('c0000000-0000-4000-8000-000000000060', 'b0000000-0000-4000-8000-000000000012', 5,
'What is the typical benefit of storing maize from October to March?',
'["Prices often nearly double, e.g. ₦150/kg to ₦280-350/kg", "Prices always fall", "Storage has no price effect", "Maize cannot be stored"]',
0,
$$Seasonal arbitrage is real: harvest-glut prices around ₦150/kg commonly climb to ₦280–₦350/kg by March–May. Hermetic storage captures that spread — if you can protect it.$$)
on conflict (id) do nothing;
