"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  AsPage,
  Card,
  Eyebrow,
  FieldLabel,
  PrimaryButton,
  inputClass,
} from "@/lib/as-ui";

/** Login — email + password, then back to the home dashboard. */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  // Already signed in → skip the form.
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) router.replace("/");
      else setChecking(false);
    });
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sign you in. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <AsPage>
        <div className="flex min-h-[40dvh] items-center justify-center">
          <div className="skeleton h-40 w-full max-w-md" />
        </div>
      </AsPage>
    );
  }

  return (
    <AsPage>
      <div className="mx-auto w-full max-w-md">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[2rem] bg-white shadow-[0_10px_35px_rgba(6,80,45,0.10)]">
          <span className="text-4xl" aria-hidden>
            👋
          </span>
        </div>
        <h1 className="text-center text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
          Welcome back
        </h1>
        <p className="mt-2 text-center text-[17px] text-neutral-500">
          Sign in to continue
        </p>

        <Card className="mt-8 rounded-[2.5rem] p-6 sm:p-8">
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
              >
                {error}
              </p>
            )}

            <PrimaryButton type="submit" disabled={loading} className="w-full">
              {loading ? "Signing in…" : "Sign in"}
            </PrimaryButton>
          </form>

          <div className="mt-5 flex items-center justify-between text-sm">
            <Link
              href="/auth/reset-password"
              className="font-bold text-green-700 underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              href="/signup"
              className="font-bold text-green-700 underline-offset-2 hover:underline"
            >
              Create an account
            </Link>
          </div>
        </Card>

        <div className="mt-6 text-center">
          <Eyebrow>Connect. Grow. Trade.</Eyebrow>
        </div>
      </div>
    </AsPage>
  );
}
