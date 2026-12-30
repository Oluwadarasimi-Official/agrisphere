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
import type { ActivityType, FarmActivity } from "../../_types";
import {
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPE_EMOJI,
  formatDate,
} from "../../_types";

const TYPES = Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[];

export default function ActivitiesManager({
  farmId,
  activities,
}: {
  farmId: string;
  activities: FarmActivity[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<ActivityType>("irrigation");
  const [date, setDate] = useState(todayISO());
  const [details, setDetails] = useState("");
  const [cost, setCost] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api(`/api/farms/${farmId}/activities`, "POST", {
        type,
        activity_date: date || undefined,
        details: details.trim() || undefined,
        cost_naira: cost.trim() === "" ? undefined : cost.trim(),
      });
      setDetails("");
      setCost("");
      setDate(todayISO());
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not log activity");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this activity log?")) return;
    setDeletingId(id);
    try {
      await api(`/api/farms/${farmId}/activities?id=${id}`, "DELETE");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete activity");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Activities ({activities.length})
        </h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showForm ? "Close" : "＋ Log activity"}
        </button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Type</FieldLabel>
                <select
                  className={inputClass}
                  value={type}
                  onChange={(e) => setType(e.target.value as ActivityType)}
                >
                  {TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_TYPE_EMOJI[t]} {ACTIVITY_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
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
            <div>
              <FieldLabel>Details</FieldLabel>
              <textarea
                className={`${inputClass} min-h-[90px] resize-y`}
                placeholder="e.g. Watered the north plot for 2 hours"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={1000}
              />
            </div>
            <div>
              <FieldLabel>Cost (₦)</FieldLabel>
              <input
                className={inputClass}
                placeholder="e.g. 5000"
                inputMode="decimal"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </div>
            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <PrimaryButton type="submit" disabled={saving} className="flex-1">
                {saving ? "Saving…" : "Log activity"}
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      {activities.length === 0 && !showForm ? (
        <EmptyState
          emoji="🧑‍🌾"
          title="No activities logged yet"
          body="Log irrigation, fertilizer application, pest control and every other farm task here."
        />
      ) : (
        <Card className="!p-0 overflow-hidden">
          {activities.map((a, i) => (
            <div
              key={a.id}
              className={`flex items-center gap-3 px-5 py-3.5 ${
                i > 0 ? "border-t border-neutral-100" : ""
              }`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                {ACTIVITY_TYPE_EMOJI[a.type] ?? "📝"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold text-neutral-900">
                  {ACTIVITY_TYPE_LABELS[a.type] ?? a.type}
                </p>
                <p className="truncate text-xs text-neutral-500">
                  {formatDate(a.activity_date)}
                  {a.details ? ` · ${a.details}` : ""}
                </p>
              </div>
              {Number(a.cost_kobo) > 0 && (
                <span className="shrink-0 text-sm font-extrabold text-[#0b7a43]">
                  {formatNaira(a.cost_kobo)}
                </span>
              )}
              <button
                onClick={() => remove(a.id)}
                disabled={deletingId === a.id}
                aria-label="Delete activity"
                className="shrink-0 rounded-full px-2 py-1 text-lg text-neutral-300 transition hover:text-red-600"
              >
                ×
              </button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
