"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AsPage,
  Eyebrow,
  PageTitle,
  Subtitle,
  Card,
  FieldLabel,
  inputClass,
  PrimaryButton,
} from "@/lib/as-ui";

export default function NewFarmPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [size, setSize] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Give your farm a name.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/farms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim() || undefined,
          size_hectares: size.trim() === "" ? undefined : size.trim(),
        }),
      });
      const json = (await res.json()) as { farm?: { id: string }; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not create farm");
      router.push(`/farm/${json.farm!.id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create farm");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AsPage>
      <Link
        href="/farm"
        className="inline-flex items-center gap-1 text-sm font-bold text-neutral-500 hover:text-neutral-800"
      >
        ← My farms
      </Link>
      <div className="mt-2">
        <Eyebrow>Grow</Eyebrow>
        <PageTitle>New farm</PageTitle>
        <Subtitle>Tell us about your farm. You can add fields and crops next.</Subtitle>
      </div>

      <Card className="mt-5">
        <form onSubmit={submit} className="space-y-4">
          <div>
            <FieldLabel htmlFor="farm-name">Farm name *</FieldLabel>
            <input
              id="farm-name"
              className={inputClass}
              placeholder="e.g. Green Acres Farm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              autoFocus
            />
          </div>
          <div>
            <FieldLabel htmlFor="farm-location">Location</FieldLabel>
            <input
              id="farm-location"
              className={inputClass}
              placeholder="e.g. Ibadan, Oyo State"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={200}
            />
          </div>
          <div>
            <FieldLabel htmlFor="farm-size">Size (hectares)</FieldLabel>
            <input
              id="farm-size"
              className={inputClass}
              placeholder="e.g. 5"
              inputMode="decimal"
              value={size}
              onChange={(e) => setSize(e.target.value)}
            />
          </div>
          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          <PrimaryButton type="submit" disabled={saving} className="w-full">
            {saving ? "Creating…" : "Create farm"}
          </PrimaryButton>
        </form>
      </Card>
    </AsPage>
  );
}
