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
  PageTitle,
  PrimaryButton,
  SecondaryButton,
  Subtitle,
  inputClass,
} from "@/lib/as-ui";
import type { Role } from "@/lib/types";

interface ProfileData {
  full_name: string;
  email: string;
  role: Role;
  location: string | null;
  business_name: string | null;
  created_at: string;
}

const ROLE_LABELS: Record<Role, string> = {
  farmer: "Farmer",
  trader: "Trader",
  buyer: "Buyer",
  technician: "Technician",
  admin: "Admin",
};

/** Profile — view/edit personal details, role badge (no self role change),
 *  change password, sign out. */
export default function ProfilePage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [phone, setPhone] = useState("");
  const [form, setForm] = useState({ full_name: "", location: "", business_name: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }
      setUserId(user.id);

      const { data: prof } = await supabase
        .from("as_profiles")
        .select("full_name, email, role, location, business_name, created_at")
        .eq("id", user.id)
        .single();
      if (prof) {
        setProfile(prof as ProfileData);
        setForm({
          full_name: prof.full_name ?? "",
          location: prof.location ?? "",
          business_name: prof.business_name ?? "",
        });
      }

      const { data: contacts } = await supabase
        .from("as_private_contacts")
        .select("phone")
        .eq("user_id", user.id)
        .single();
      if (contacts?.phone) setPhone(contacts.phone);
    })();
  }, [router]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const supabase = createClient();
      const { error: pErr } = await supabase
        .from("as_profiles")
        .update({
          full_name: form.full_name.trim(),
          location: form.location.trim() || null,
          business_name: form.business_name.trim() || null,
        })
        .eq("id", userId);
      if (pErr) throw pErr;

      const { error: cErr } = await supabase
        .from("as_private_contacts")
        .update({ phone: phone.trim() || null })
        .eq("user_id", userId);
      if (cErr) throw cErr;

      setNotice("Profile updated.");
      setProfile((p) =>
        p ? { ...p, full_name: form.full_name.trim(), location: form.location.trim() || null, business_name: form.business_name.trim() || null } : p
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 8) {
      setPwMsg("Password must be at least 8 characters.");
      return;
    }
    setPwLoading(true);
    try {
      const supabase = createClient();
      const { error: pwErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (pwErr) throw pwErr;
      setNewPassword("");
      setPwMsg("Password changed.");
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setPwLoading(false);
    }
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  if (!profile) {
    return (
      <AsPage>
        <div className="space-y-4">
          <div className="skeleton h-16 w-64" />
          <div className="skeleton h-72 w-full" />
        </div>
      </AsPage>
    );
  }

  return (
    <AsPage>
      <Eyebrow>Your account</Eyebrow>
      <div className="mt-1 flex items-center justify-between gap-3">
        <PageTitle>Profile</PageTitle>
        <span className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-2 text-sm font-bold text-green-800">
          {ROLE_LABELS[profile.role] ?? profile.role}
        </span>
      </div>
      <Subtitle>Update your details. Your role cannot be changed by you.</Subtitle>

      <div className="mt-6 space-y-5">
        <Card>
          <form onSubmit={saveProfile} className="space-y-5">
            <div>
              <FieldLabel htmlFor="full_name">Full name</FieldLabel>
              <input
                id="full_name"
                className={inputClass}
                value={form.full_name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, full_name: e.target.value }))
                }
                required
              />
            </div>
            <div>
              <FieldLabel>Email</FieldLabel>
              <input className={inputClass} value={profile.email} disabled />
              <p className="mt-1 text-xs text-neutral-400">
                Email is tied to your sign-in and can&apos;t be changed here.
              </p>
            </div>
            <div>
              <FieldLabel htmlFor="phone">Phone</FieldLabel>
              <input
                id="phone"
                className={inputClass}
                placeholder="+234 …"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
            </div>
            <div>
              <FieldLabel htmlFor="location">Location</FieldLabel>
              <input
                id="location"
                className={inputClass}
                placeholder="e.g. Ilorin, Kwara"
                value={form.location}
                onChange={(e) =>
                  setForm((f) => ({ ...f, location: e.target.value }))
                }
              />
            </div>
            <div>
              <FieldLabel htmlFor="business_name">Business name</FieldLabel>
              <input
                id="business_name"
                className={inputClass}
                placeholder="e.g. Dara Agro Ventures"
                value={form.business_name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, business_name: e.target.value }))
                }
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
            {notice && (
              <p className="rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
                {notice}
              </p>
            )}

            <PrimaryButton type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving ? "Saving…" : "Save changes"}
            </PrimaryButton>
          </form>
        </Card>

        <Card>
          <h2 className="text-lg font-extrabold text-neutral-900">
            Change password
          </h2>
          <form onSubmit={changePassword} className="mt-4 space-y-4">
            <div>
              <FieldLabel htmlFor="new_password">New password</FieldLabel>
              <input
                id="new_password"
                type="password"
                className={inputClass}
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            {pwMsg && (
              <p className="rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
                {pwMsg}
              </p>
            )}
            <SecondaryButton type="submit" disabled={pwLoading}>
              {pwLoading ? "Updating…" : "Update password"}
            </SecondaryButton>
          </form>
        </Card>

        <Card>
          <h2 className="text-lg font-extrabold text-neutral-900">Session</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Signed in as {profile.email} since{" "}
            {new Date(profile.created_at).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
            .
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/notifications"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-6 py-3 text-[15px] font-bold text-neutral-800 shadow-sm transition active:scale-[0.98]"
            >
              🔔 Notifications
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-3 text-[15px] font-bold text-white shadow-lg shadow-red-900/20 transition active:scale-[0.98]"
            >
              Sign out
            </button>
          </div>
        </Card>
      </div>
    </AsPage>
  );
}
