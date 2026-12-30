import { NextResponse } from "next/server";
import { fetchWithTimeout } from "@/lib/fetch-timeout";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/config";

// Health must never be statically cached — a stale timestamp hides outages.
export const dynamic = "force-dynamic";

/**
 * GET /api/health — verifies the app is up, the database is reachable,
 * and reports which optional integrations are configured.
 * NEVER reveals secret values — only booleans.
 */
export async function GET() {
  const checks: Record<string, boolean | string> = {
    app: true,
    timestamp: new Date().toISOString(),
  };

  const supabaseConfigured = Boolean(
    SUPABASE_URL && SUPABASE_ANON_KEY
  );
  checks.supabase_configured = supabaseConfigured;

  if (supabaseConfigured) {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const db = createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY,
        { auth: { persistSession: false }, global: { fetch: fetchWithTimeout(10000) } }
      );
      const { error } = await db
        .from("as_categories")
        .select("id", { count: "exact", head: true });
      checks.database = error ? "unreachable" : true;
    } catch (e) {
      checks.database = "unreachable";
    }
  } else {
    checks.database = "not_configured";
  }

  // Integration availability — booleans only, never values.
  checks.ai_gemini_configured = Boolean(process.env.GEMINI_API_KEY);
  checks.ai_groq_configured = Boolean(process.env.GROQ_API_KEY);
  checks.email_resend_configured = Boolean(process.env.RESEND_API_KEY);

  const ok = checks.database === true;
  return NextResponse.json(checks, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
