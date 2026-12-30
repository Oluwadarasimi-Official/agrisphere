"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  AsPage,
  Card,
  Eyebrow,
  FieldLabel,
  PrimaryButton,
  inputClass,
} from "@/lib/as-ui";

/** Request a password-reset email (link points to /auth/update-password). */
export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const mail = email.trim().toLowerCase();
    if (!mail) return setError("Please enter your email address.");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        mail,
        { redirectTo: `${location.origin}/auth/update-password` }
      );
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send the reset email."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AsPage>
      <div className="mx-auto w-full max-w-md">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[2rem] bg-white shadow-[0_10px_35px_rgba(6,80,45,0.10)]">
          <span className="text-4xl" aria-hidden>
            🔑
          </span>
        </div>
        <h1 className="text-center text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
          Reset password
        </h1>
        <p className="mt-2 text-center text-[17px] text-neutral-500">
          {sent
            ? "Check your inbox"
            : "Enter your email and we'll send you a reset link"}
        </p>

        <Card className="mt-8 rounded-[2.5rem] p-6 sm:p-8">
          {sent ? (
            <div className="text-center">
              <p className="text-[15px] text-neutral-600">
                We sent a password reset link to{" "}
                <strong>{email.trim()}</strong>. Tap it to set a new password.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#0c9b4e] px-6 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.98]"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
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

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                >
                  {error}
                </p>
              )}

              <PrimaryButton type="submit" disabled={loading} className="w-full">
                {loading ? "Sending…" : "Send reset link"}
              </PrimaryButton>

              <p className="text-center text-sm text-neutral-500">
                Remembered it?{" "}
                <Link
                  href="/login"
                  className="font-bold text-green-700 underline-offset-2 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>
          )}
        </Card>

        <div className="mt-6 text-center">
          <Eyebrow>Connect. Grow. Trade.</Eyebrow>
        </div>
      </div>
    </AsPage>
  );
}
