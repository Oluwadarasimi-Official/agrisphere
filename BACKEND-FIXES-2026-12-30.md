# AgriSphere backend fixes — 30 Dec 2026

UI untouched (emerald look/design unchanged; only data-fetching code in app/page.tsx changed, no markup/classes).

## Root cause of 22s homepage
Supabase project `qjvtcxkdbcxojyuzmttu.supabase.co` does not resolve (paused/deleted free-tier project). Every server query waited on network timeouts, sequentially: homepage auth + 3 queries = ~21.6s consistently; /market ~15s; /academy, /services ~8s; /login, /signup ~1.1s (no DB). Stored Supabase management token returns 403 for this project (different account), so it cannot be restored from here — David must restore/unpause it in the Supabase dashboard, or approve migrating `as_*` tables (migrations + seed exist in supabase/) to the shared project.

## Bugs fixed in code
1. `/api/health` was statically cached (timestamp frozen 2026-10-09, X-Vercel-Cache HIT) hiding the outage → `force-dynamic`, `Cache-Control: no-store`, 4s DB timeout, generic "unreachable" (no raw error leak), honest 503.
2. No fetch timeouts anywhere → new `lib/fetch-timeout.ts`; Supabase server/service/middleware clients 4s, browser client 15s.
3. Middleware ran `auth.getUser()` network call on every request incl. anonymous → skipped when no `sb-*-auth-token` cookie; failures caught.
4. Homepage 4 sequential awaits → parallel `Promise.all` with 4s cap + empty-section fallback.
5. `lib/auth.ts` toErrorResponse leaked raw DB/provider messages despite its comment → sanitized; internal errors return generic 503, plain validation messages pass through.
6. AI chat timeout 25s per provider (50s worst case) → 12s each, Gemini→Groq fallback unchanged.

## Verification (local, dead-DB conditions)
- `npm run build` exit 0; `npm test` 22/22 pass.
- Local prod server: home 200 in 4.2s (was 21.6s live), market 200 in 8.0s (was ~15s), health fresh timestamp + database:"unreachable" + 503.
- Auth/marketplace/orders/etc flows could not be exercised end-to-end: backend DB unreachable.

## Deploy blocker
Source is not a git repo; original deploy was Vercel file-upload. Vercel MCP `get_project agrisphereworld` returns team-access error (structural 403, known). Fixes are in ~/workspace/agrisphere/ but NOT live. Needs: David authorizes Vercel team access, or project git-linked to a GitHub repo for auto-deploy. Also restore Supabase project (above) — without it live data/auth stay down regardless of code.
