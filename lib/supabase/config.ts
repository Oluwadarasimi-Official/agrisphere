// Public Supabase config (anon key is public by design; RLS enforces access).
// Env vars override these defaults when set in the deploy platform.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://vtappsupjgsuzhemypkq.supabase.co";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0YXBwc3VwamdzdXpoZW15cGtxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0MTUzNjcsImV4cCI6MjEwNTk5MTM2N30.o-Jn6F_MtI9fsVibGZU6bB1leZKg68hsr9ztyZzIiQw";
