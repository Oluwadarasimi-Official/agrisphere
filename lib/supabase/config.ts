// Public Supabase config (anon key is public by design; RLS enforces access).
// Env vars override these defaults when set in the deploy platform.
const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Old project qjvtcxkdbcxojyuzmttu is dead; ignore stale env pointing at it.
export const SUPABASE_URL =
  (envUrl && !envUrl.includes("qjvtcxkdbcxojyuzmttu") ? envUrl : "") || "https://vtappsupjgsuzhemypkq.supabase.co";
export const SUPABASE_ANON_KEY =
  (envUrl && !envUrl.includes("qjvtcxkdbcxojyuzmttu")
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    : "") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0YXBwc3VwamdzdXpoZW15cGtxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MTUzNjcsImV4cCI6MjEwNTk5MTM2N30.o-Jn6F_MtI9fsVibGZU6bB1leZKg68hsr9ztyZzIiQw";
