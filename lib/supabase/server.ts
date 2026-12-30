import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { fetchWithTimeout } from "@/lib/fetch-timeout";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/config";

/**
 * Server-side Supabase client bound to the request cookies.
 * Respects RLS as the signed-in user. Use in Server Components and Route Handlers.
 */
export function createClient() {
  const cookieStore = cookies();
  return createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      global: { fetch: fetchWithTimeout(10000) },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component — middleware refreshes the session.
          }
        },
      },
    }
  );
}

/**
 * Service-role client for server-only privileged work (webhooks, admin jobs).
 * NEVER import this in client components. RLS is bypassed — authorize manually.
 */
export function createServiceClient() {
  const url = SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createClient } = require("@supabase/supabase-js");
  return createClient(url, key, { auth: { persistSession: false }, global: { fetch: fetchWithTimeout(10000) } });
}
