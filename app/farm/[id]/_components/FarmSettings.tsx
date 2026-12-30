"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  DangerButton,
} from "@/lib/as-ui";
import { api } from "../../_components/api";
import type { Farm } from "../../_types";

export default function FarmSettings({ farm }: { farm: Farm }) {
  const router = useRouter();
  const [name, setName] = useState(farm.name);
  const [location, setLocation] = useState(farm.location ?? "");
  const [size, setSize] = useState(
    farm.size_hectares != null ? String(farm.size_hectares) : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("The farm needs a name.");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/farms/${farm.id}`, "PATCH", {
        name: name.trim(),
        location: location.trim(),
        size_hectares: size.trim() === "" ? null : size.trim(),
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (
      !confirm(
        `Delete "${farm.name}"? This removes its fields, crop plans, tasks, activities, harvests, expenses and equipment. This cannot be undone.`
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      await api(`/api/farms/${farm.id}`, "DELETE");
      router.push("/farm");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete farm");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Farm settings
        </h2>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <FieldLabel>Farm name *</FieldLabel>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Location</FieldLabel>
              <input
                className={inputClass}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={200}
              />
            </div>
            <div>
              <FieldLabel>Size (hectares)</FieldLabel>
              <input
                className={inputClass}
                inputMode="decimal"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              />
            </div>
          </div>
          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <PrimaryButton type="submit" disabled={saving} className="flex-1">
              {saving ? "Saving…" : "Save changes"}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                setName(farm.name);
                setLocation(farm.location ?? "");
                setSize(farm.size_hectares != null ? String(farm.size_hectares) : "");
                setError(null);
              }}
            >
              Reset
            </SecondaryButton>
          </div>
        </form>
      </Card>

      <Card className="border-red-100">
        <h3 className="text-base font-extrabold text-red-700">Danger zone</h3>
        <p className="mt-1 text-sm text-neutral-500">
          Deleting this farm removes everything under it — fields, crops, tasks,
          activities, harvests, expenses and equipment.
        </p>
        <DangerButton onClick={remove} disabled={deleting} className="mt-3">
          {deleting ? "Deleting…" : "Delete this farm"}
        </DangerButton>
      </Card>
    </div>
  );
}
