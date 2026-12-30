# AgriSphere — Connect. Grow. Trade.

A complete, database-driven agricultural technology platform: marketplace, trader
business management (inventory, sales, P&L), community, messaging, Agri Academy,
farm management, AI assistant, services, logistics, notifications, and admin —
rebuilt with real functionality behind the original AgriSphere interface.

**Stack:** Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase
(PostgreSQL + Auth). Deploys on Vercel.

## Quick start (local)

```bash
cd agrisphere
npm install
cp .env.example .env.local   # fill in your Supabase values
npm run dev                  # http://localhost:3000
```

## 1. Create the Supabase project

1. Go to https://supabase.com/dashboard → New project.
2. Project Settings → API: copy the **Project URL** and **anon public** key,
   and the **service_role** key (server-only).
3. Authentication → Providers → Email: enable **Confirm email** (signup sends a
   verification link to `/auth/callback`).

## 2. Run the database migrations (in order)

In the Supabase dashboard → SQL Editor, run each file from `supabase/migrations/`:

1. `0001_schema.sql` — all tables, indexes, RLS policies, helper functions,
   and the auto-profile trigger. (~60 tables, RLS enabled on every table.)
2. `0002_marketplace.sql` — atomic `as_checkout(...)` RPC for marketplace orders.
3. `0003_trader.sql` — atomic `as_apply_sale(...)` RPC for trader sales.

## 3. Load seed data (optional but recommended)

Run in the SQL Editor, after the migrations:

- `supabase/seed.sql` — 12 categories, 14 products with naira prices, 8 services,
  6 community posts. References three demo profile UUIDs; create matching auth
  users first (Authentication → Add user, or the Admin API with these exact IDs),
  then re-run the seed so names/roles backfill:
  - `11111111-1111-4111-8111-111111111111` — Adaeze Okafor (farmer)
  - `22222222-2222-4222-8222-222222222222` — Musa Ibrahim (trader)
  - `33333333-3333-4333-8333-333333333333` — Funke Adeyemi (technician)
- `supabase/seed_academy.sql` — 12 courses, 48 lessons of real Nigerian-context
  teaching content, 12 quizzes (60 questions).

To make a user an **admin**, update their profile row:
`update as_profiles set role='admin' where email='you@example.com';`

## 4. Environment variables

Copy `.env.example` → `.env.local` (local) and set the same values in Vercel
(Project Settings → Environment Variables) for production:

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | for scripts | Server-only. Never expose to the browser |
| `NEXT_PUBLIC_APP_URL` | yes | e.g. `https://agrisphere.vercel.app` |
| `GEMINI_API_KEY` | for AI | Google Gemini key — **server-side only** |
| `GEMINI_MODEL` | no | Default `gemini-3-flash-preview` |
| `GROQ_API_KEY` | for AI failover | Groq key — **server-side only** |
| `GROQ_MODEL` | no | Default `openai/gpt-oss-120b` |
| `RESEND_API_KEY` / `EMAIL_FROM` | no | Only if custom email is wired later |

The Agri Intelligence chat tries **Gemini first, then automatically fails over to
Groq** on any API error/timeout/quota failure. With neither key set it shows a
graceful "AI unavailable" state. Keys never touch frontend code.

## 5. Deploy to Vercel

```bash
npm i -g vercel
vercel            # link / create the project
vercel --prod     # deploy production
```

Or: push to GitHub → Vercel dashboard → Import project. Set the env vars above
in the Vercel project settings, then deploy. No special build config needed
(`next build` is the default).

## 6. Verify

- `GET /api/health` — returns `{ app, database, supabase_configured,
  ai_gemini_configured, ai_groq_configured, ... }`. Reports **booleans only**,
  never secret values. HTTP 503 when the database is unreachable.
- `npm run typecheck` — `tsc --noEmit`, must be clean.
- `npm test` — vitest unit tests for money + finance (22 tests).

## Architecture notes

- **Money:** every monetary value is stored and computed as **integer kobo**
  (Postgres `bigint`, 1 naira = 100 kobo). `lib/money.ts` converts/displays;
  `lib/finance.ts` implements FIFO costing, sale totals, and P&L — all pure and
  unit-tested. Never use floats for money.
- **Auth:** Supabase Auth (email/password, email verification, password reset,
  persistent sessions). Roles in `as_profiles`: farmer, trader, buyer,
  technician, admin. Users cannot escalate their own role (RLS enforced).
- **Trader sales** run through the atomic `as_apply_sale` RPC: idempotent on
  `(business_id, idempotency_key)`, re-checks batch stock under row locks
  (overselling impossible), writes sale + lines + batch updates + movements in
  one transaction.
- **Marketplace checkout** runs through the atomic `as_checkout` RPC with the
  same guarantees. `payment_status` stays `pending` — the app never claims a
  payment succeeded unless confirmed.
- **RLS** is enabled on every table. Private business records, orders, messages,
  farms, notifications, and AI history are scoped to owners/members; public
  catalog content (products, posts, courses, services) is anonymously readable.
- **Logistics** tracks delivery status as text + timestamps only — no fake GPS.

## Project layout

```
app/                  # pages (mobile-first, bottom nav: Home/Market/Community/Messages/Profile)
app/api/              # 63 route handlers (auth-checked, server-validated)
components/           # BottomNav, AiChat (floating Agri Intelligence)
lib/                  # money, finance (FIFO/P&L), auth, ai (Gemini→Groq failover),
                      # supabase clients, trader (POS helpers), as-ui (design kit)
supabase/migrations/  # 0001 schema+RLS, 0002 marketplace RPC, 0003 trader RPC
supabase/             # seed.sql, seed_academy.sql
tests/                # vitest: money + finance
```
