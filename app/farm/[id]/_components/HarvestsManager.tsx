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
  EmptyState,
} from "@/lib/as-ui";
import { formatNaira } from "@/lib/money";
import { api, todayISO } from "../../_components/api";
import type { Harvest } from "../../_types";
import { formatDate } from "../../_types";

const UNITS = ["kg", "tonnes", "bags", "crates", "tubers", "bunches", "litres"];

export default function HarvestsManager({
  farmId,
  harvests,
}: {
  farmId: string;
  harvests: Harvest[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [crop, setCrop] = useState("");
  const [date, setDate] = useState(todayISO());
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("kg");
  const [revenue, setRevenue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!crop.trim()) {
      setError("Name the crop harvested.");
      return;
    }
    if (!quantity.trim() || Number(quantity) <= 0) {
      setError("Enter a quantity greater than zero.");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/farms/${farmId}/harvests`, "POST", {
        crop: crop.trim(),
        harvest_date: date || undefined,
        quantity: quantity.trim(),
        unit,
        revenue_naira: revenue.trim() === "" ? undefined : revenue.trim(),
      });
      setCrop("");
      setQuantity("");
      setRevenue("");
      setDate(todayISO());
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not log harvest");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this harvest record?")) return;
    setDeletingId(id);
    try {
      await api(`/api/farms/${farmId}/harvests?id=${id}`, "DELETE");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete harvest");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Harvests ({harvests.length})
        </h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showForm ? "Close" : "＋ Log harvest"}
        </button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Crop *</FieldLabel>
                <input
                  className={inputClass}
                  placeholder="e.g. Maize"
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div>
                <FieldLabel>Date</FieldLabel>
                <input
                  type="date"
                  className={inputClass}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Quantity *</FieldLabel>
                <input
                  className={inputClass}
                  placeholder="e.g. 500"
                  inputMode="decimal"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Unit</FieldLabel>
                <select
                  className={inputClass}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <FieldLabel>Revenue (₦)</FieldLabel>
              <input
                className={inputClass}
                placeholder="e.g. 250000 — leave empty if not sold yet"
                inputMode="decimal"
                value={revenue}
                onChange={(e) => setRevenue(e.target.value)}
              />
            </div>
            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <PrimaryButton type="submit" disabled={saving} className="flex-1">
                {saving ? "Saving…" : "Log harvest"}
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      {harvests.length === 0 && !showForm ? (
        <EmptyState
          emoji="🌾"
          title="No harvests logged yet"
          body="Record every harvest with its quantity and revenue to see what each season earns."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {harvests.map((h) => (
            <Card key={h.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-extrabold tracking-tight text-neutral-900">
                    {h.crop}
                  </h3>
                  <p className="mt-1 text-sm text-neutral-500">
                    {formatDate(h.harvest_date)} · {Number(h.quantity).toLocaleString()} {h.unit}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                  🌾
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-lg font-extrabold text-[#0b7a43]">
                  {formatNaira(h.revenue_kobo)}
                </span>
                <DangerButton
                  onClick={() => remove(h.id)}
                  disabled={deletingId === h.id}
                  className="!px-4 !py-2"
                >
                  {deletingId === h.id ? "Deleting…" : "Delete"}
                </DangerButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
