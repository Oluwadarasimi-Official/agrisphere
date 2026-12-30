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
import type { CropPlan, CropStatus, Field } from "../../_types";
import { CROP_STATUS_LABELS, formatDate } from "../../_types";

const STATUSES = Object.keys(CROP_STATUS_LABELS) as CropStatus[];

function CropForm({
  farmId,
  fields,
  initial,
  onDone,
}: {
  farmId: string;
  fields: Field[];
  initial?: CropPlan;
  onDone: () => void;
}) {
  const router = useRouter();
  const [crop, setCrop] = useState(initial?.crop ?? "");
  const [variety, setVariety] = useState(initial?.variety ?? "");
  const [fieldId, setFieldId] = useState(initial?.field_id ?? "");
  const [planting, setPlanting] = useState(initial?.planting_date ?? "");
  const [harvest, setHarvest] = useState(initial?.expected_harvest_date ?? "");
  const [status, setStatus] = useState<CropStatus>(initial?.status ?? "planned");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!crop.trim()) {
      setError("Name the crop.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        crop: crop.trim(),
        variety: variety.trim() || undefined,
        field_id: fieldId || undefined,
        planting_date: planting || undefined,
        expected_harvest_date: harvest || undefined,
        status,
      };
      if (initial) {
        await api(`/api/farms/${farmId}/crops/${initial.id}`, "PATCH", payload);
      } else {
        await api(`/api/farms/${farmId}/crops`, "POST", payload);
      }
      onDone();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save crop plan");
    } finally {
      setSaving(false);
    }
  }

  return (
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
          <FieldLabel>Variety</FieldLabel>
          <input
            className={inputClass}
            placeholder="e.g. Oba Super 2"
            value={variety}
            onChange={(e) => setVariety(e.target.value)}
            maxLength={120}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Field</FieldLabel>
          <select
            className={inputClass}
            value={fieldId}
            onChange={(e) => setFieldId(e.target.value)}
          >
            <option value="">Whole farm</option>
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <FieldLabel>Status</FieldLabel>
          <select
            className={inputClass}
            value={status}
            onChange={(e) => setStatus(e.target.value as CropStatus)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {CROP_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Planting date</FieldLabel>
          <input
            type="date"
            className={inputClass}
            value={planting}
            onChange={(e) => setPlanting(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel>Expected harvest</FieldLabel>
          <input
            type="date"
            className={inputClass}
            value={harvest}
            onChange={(e) => setHarvest(e.target.value)}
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
          {saving ? "Saving…" : initial ? "Save changes" : "Add crop plan"}
        </PrimaryButton>
        {initial && (
          <SecondaryButton type="button" onClick={onDone}>
            Cancel
          </SecondaryButton>
        )}
      </div>
    </form>
  );
}

export default function CropsManager({
  farmId,
  crops,
  fields,
}: {
  farmId: string;
  crops: CropPlan[];
  fields: Field[];
}) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function remove(id: string) {
    if (!confirm("Delete this crop plan?")) return;
    setDeletingId(id);
    try {
      await api(`/api/farms/${farmId}/crops/${id}`, "DELETE");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete crop plan");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Crop plans ({crops.length})
        </h2>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showAdd ? "Close" : "＋ Add crop"}
        </button>
      </div>

      {showAdd && (
        <Card>
          <CropForm farmId={farmId} fields={fields} onDone={() => setShowAdd(false)} />
        </Card>
      )}

      {crops.length === 0 && !showAdd ? (
        <EmptyState
          emoji="🌱"
          title="No crop plans yet"
          body="Plan what to plant, where and when — then track it through to harvest."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {crops.map((c) => (
            <Card key={c.id}>
              {editingId === c.id ? (
                <CropForm
                  farmId={farmId}
                  fields={fields}
                  initial={c}
                  onDone={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-extrabold tracking-tight text-neutral-900">
                        {c.crop}
                        {c.variety && (
                          <span className="font-semibold text-neutral-500">
                            {" "}
                            · {c.variety}
                          </span>
                        )}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-500">
                        {c.field_name ? `🗺️ ${c.field_name}` : "Whole farm"}
                      </p>
                    </div>
                    <StatusPill status={c.status}>
                      {CROP_STATUS_LABELS[c.status]}
                    </StatusPill>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
                    <span>🌱 Planted: {formatDate(c.planting_date)}</span>
                    <span>🌾 Harvest: {formatDate(c.expected_harvest_date)}</span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => setEditingId(c.id)}
                      className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold text-neutral-700 transition active:scale-[0.97]"
                    >
                      Edit
                    </button>
                    <DangerButton
                      onClick={() => remove(c.id)}
                      disabled={deletingId === c.id}
                      className="!px-4 !py-2"
                    >
                      {deletingId === c.id ? "Deleting…" : "Delete"}
                    </DangerButton>
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
