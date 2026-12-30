"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  AsPage,
  Card,
  Eyebrow,
  FieldLabel,
  PrimaryButton,
  inputClass,
} from "@/lib/as-ui";

/**
 * Set a new password after following a reset link.
 * The reset link carries a PKCE code — exchange it for a session first.
 */
function UpdatePasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const code = searchParams.get("code");
    (async () => {
      try {
        if (code) {
          const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }
        // Implicit (hash) links are picked up automatically by the client.
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setError(
            "This reset link is invalid or has expired. Request a new one below."
          );
        } else {
          setReady(true);
        }
      } catch {
        setError(
          "This reset link is invalid or has expired. Request a new one below."
        );
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8)
      return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) throw updateError;
      router.replace("/?password=updated");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update your password."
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
            🔒
          </span>
        </div>
        <h1 className="text-center text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
          New password
        </h1>
        <p className="mt-2 text-center text-[17px] text-neutral-500">
          Choose a fresh password
        </p>

        <Card className="mt-8 rounded-[2.5rem] p-6 sm:p-8">
          {!ready ? (
            <div className="text-center">
              {error ? (
                <>
                  <p
                    role="alert"
                    className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                  >
                    {error}
                  </p>
                  <Link
                    href="/auth/reset-password"
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#0c9b4e] px-6 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.98]"
                  >
                    Request a new link
                  </Link>
                </>
              ) : (
                <div className="skeleton h-32 w-full" />
              )}
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-5">
              <div>
                <FieldLabel htmlFor="password">New password</FieldLabel>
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
                <FieldLabel htmlFor="confirm">Confirm new password</FieldLabel>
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

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                >
                  {error}
                </p>
              )}

              <PrimaryButton type="submit" disabled={loading} className="w-full">
                {loading ? "Updating…" : "Set new password"}
              </PrimaryButton>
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

export default function UpdatePasswordPage() {
  return (
    <Suspense
      fallback={
        <AsPage>
          <div className="mx-auto w-full max-w-md">
            <div className="skeleton h-40 w-full" />
          </div>
        </AsPage>
      }
    >
      <UpdatePasswordForm />
    </Suspense>
  );
}
