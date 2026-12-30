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
import type { Role } from "@/lib/types";

const ROLES: { value: Exclude<Role, "admin">; label: string }[] = [
  { value: "buyer", label: "Buyer" },
  { value: "farmer", label: "Farmer" },
  { value: "trader", label: "Trader" },
  { value: "technician", label: "Technician" },
];

/** Signup — full name, email, password, role; profile row is auto-created
 *  by the as_handle_new_user trigger using the metadata below. */
export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<Exclude<Role, "admin">>("buyer");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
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

    const name = fullName.trim();
    const mail = email.trim().toLowerCase();
    if (name.length < 2) return setError("Please enter your full name.");
    if (password.length < 8)
      return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: mail,
        password,
        options: {
          data: { full_name: name, role, app: "agrisphere" },
          emailRedirectTo: `${location.origin}/auth/callback`,
        },
      });
      if (signUpError) throw signUpError;
      if (data.session) {
        // Email confirmation is off — user is logged in immediately.
        router.replace("/");
        router.refresh();
        return;
      }
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create your account. Try again."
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

  if (sent) {
    return (
      <AsPage>
        <div className="mx-auto w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[2rem] bg-white shadow-[0_10px_35px_rgba(6,80,45,0.10)]">
            <span className="text-4xl" aria-hidden>
              📧
            </span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
            Check your email
          </h1>
          <p className="mt-3 text-[17px] text-neutral-500">
            We sent a confirmation link to <strong>{email.trim()}</strong>. Tap
            it to activate your account, then sign in.
          </p>
          <Card className="mt-8 p-6">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0c9b4e] px-6 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.98]"
            >
              Go to sign in
            </Link>
          </Card>
        </div>
      </AsPage>
    );
  }

  return (
    <AsPage>
      <div className="mx-auto w-full max-w-md">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-[2rem] bg-white shadow-[0_10px_35px_rgba(6,80,45,0.10)]">
          <span className="text-4xl" aria-hidden>
            👤+
          </span>
        </div>
        <h1 className="text-center text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
          Create your account
        </h1>
        <p className="mt-2 text-center text-[17px] text-neutral-500">
          Sign up to get started
        </p>

        <Card className="mt-8 rounded-[2.5rem] p-6 sm:p-8">
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <FieldLabel htmlFor="fullName">Full name</FieldLabel>
              <input
                id="fullName"
                type="text"
                required
                autoComplete="name"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>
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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel htmlFor="confirm">Confirm Password</FieldLabel>
              <input
                id="confirm"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <FieldLabel>I&apos;m joining as</FieldLabel>
              <div
                className="grid grid-cols-2 gap-2.5"
                role="radiogroup"
                aria-label="Choose your role"
              >
                {ROLES.map((r) => {
                  const active = role === r.value;
                  return (
                    <button
                      key={r.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setRole(r.value)}
                      className={`rounded-[1.5rem] border px-4 py-3.5 text-[15px] font-bold transition active:scale-[0.97] ${
                        active
                          ? "border-green-600 bg-green-50 text-green-800 shadow-sm"
                          : "border-neutral-200 bg-white text-neutral-800"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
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
              {loading ? "Creating account…" : "Create account"}
            </PrimaryButton>
          </form>

          <p className="mt-5 text-center text-sm text-neutral-500">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-green-700 underline-offset-2 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </Card>

        <div className="mt-6 text-center">
          <Eyebrow>Connect. Grow. Trade.</Eyebrow>
        </div>
      </div>
    </AsPage>
  );
}
