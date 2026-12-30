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
import { api } from "../../_components/api";
import { StatusPill } from "./pills";
import type { Equipment, EquipmentStatus } from "../../_types";
import { EQUIPMENT_STATUS_EMOJI } from "../../_types";

const STATUSES: EquipmentStatus[] = ["working", "maintenance", "broken"];
const STATUS_LABELS: Record<EquipmentStatus, string> = {
  working: "Working",
  maintenance: "Maintenance",
  broken: "Broken",
};

export default function EquipmentManager({
  farmId,
  equipment,
}: {
  farmId: string;
  equipment: Equipment[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<EquipmentStatus>("working");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Name the equipment.");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/farms/${farmId}/equipment`, "POST", {
        name: name.trim(),
        status,
      });
      setName("");
      setStatus("working");
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add equipment");
    } finally {
      setSaving(false);
    }
  }

  async function setItemStatus(id: string, next: EquipmentStatus) {
    setBusyId(id);
    try {
      await api(`/api/farms/${farmId}/equipment/${id}`, "PATCH", { status: next });
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not update status");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Remove this equipment?")) return;
    setBusyId(id);
    try {
      await api(`/api/farms/${farmId}/equipment/${id}`, "DELETE");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not remove equipment");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Equipment ({equipment.length})
        </h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showForm ? "Close" : "＋ Add equipment"}
        </button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <FieldLabel>Equipment name *</FieldLabel>
              <input
                className={inputClass}
                placeholder="e.g. Water pump, Knapsack sprayer"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                autoFocus
              />
            </div>
            <div>
              <FieldLabel>Condition</FieldLabel>
              <select
                className={inputClass}
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {EQUIPMENT_STATUS_EMOJI[s]} {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <PrimaryButton type="submit" disabled={saving} className="flex-1">
                {saving ? "Adding…" : "Add equipment"}
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      {equipment.length === 0 && !showForm ? (
        <EmptyState
          emoji="🚜"
          title="No equipment listed"
          body="Keep an inventory of your tools and machines and track their condition."
        />
      ) : (
        <Card className="!p-0 overflow-hidden">
          {equipment.map((e, i) => (
            <div
              key={e.id}
              className={`flex items-center gap-3 px-5 py-3.5 ${
                i > 0 ? "border-t border-neutral-100" : ""
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                🚜
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-neutral-900">
                  {e.name}
                </p>
                <div className="mt-1 flex gap-1">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      disabled={busyId === e.id}
                      onClick={() => setItemStatus(e.id, s)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                        e.status === s
                          ? "bg-[#0b7a43] text-white"
                          : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200"
                      }`}
                      title={`Mark as ${STATUS_LABELS[s]}`}
                    >
                      {EQUIPMENT_STATUS_EMOJI[s]}
                    </button>
                  ))}
                </div>
              </div>
              <StatusPill status={e.status}>
                {EQUIPMENT_STATUS_EMOJI[e.status]} {STATUS_LABELS[e.status]}
              </StatusPill>
              <button
                onClick={() => remove(e.id)}
                disabled={busyId === e.id}
                aria-label="Remove equipment"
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
