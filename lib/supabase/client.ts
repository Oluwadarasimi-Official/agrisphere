"use client";

import { createBrowserClient } from "@supabase/ssr";
import { fetchWithTimeout } from "@/lib/fetch-timeout";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/supabase/config";

/** Browser-side Supabase client (uses anon key; RLS enforced server-side). */
export function createClient() {
  return createBrowserClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    { global: { fetch: fetchWithTimeout(15000) } }
  );
}
