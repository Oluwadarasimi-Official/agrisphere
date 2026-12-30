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
import type { Field } from "../../_types";

const SOIL_SUGGESTIONS = ["Loamy", "Sandy", "Clay", "Silt", "Laterite", "Sandy loam"];

function FieldForm({
  farmId,
  initial,
  onDone,
}: {
  farmId: string;
  initial?: Field;
  onDone: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [size, setSize] = useState(
    initial?.size_hectares != null ? String(initial.size_hectares) : ""
  );
  const [soil, setSoil] = useState(initial?.soil_type ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Give the field a name.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        size_hectares: size.trim() === "" ? undefined : size.trim(),
        soil_type: soil.trim() || undefined,
      };
      if (initial) {
        await api(`/api/farms/${farmId}/fields/${initial.id}`, "PATCH", payload);
      } else {
        await api(`/api/farms/${farmId}/fields`, "POST", payload);
      }
      onDone();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save field");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <FieldLabel htmlFor={initial ? `fname-${initial.id}` : "fname"}>
          Field name *
        </FieldLabel>
        <input
          id={initial ? `fname-${initial.id}` : "fname"}
          className={inputClass}
          placeholder="e.g. North Plot"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={120}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Size (hectares)</FieldLabel>
          <input
            className={inputClass}
            placeholder="e.g. 2.5"
            inputMode="decimal"
            value={size}
            onChange={(e) => setSize(e.target.value)}
          />
        </div>
        <div>
          <FieldLabel>Soil type</FieldLabel>
          <input
            className={inputClass}
            placeholder="e.g. Loamy"
            value={soil}
            onChange={(e) => setSoil(e.target.value)}
            list={initial ? undefined : "soil-suggestions"}
            maxLength={120}
          />
        </div>
      </div>
      {!initial && (
        <datalist id="soil-suggestions">
          {SOIL_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <PrimaryButton type="submit" disabled={saving} className="flex-1">
          {saving ? "Saving…" : initial ? "Save changes" : "Add field"}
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

export default function FieldsManager({
  farmId,
  fields,
}: {
  farmId: string;
  fields: Field[];
}) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function remove(id: string) {
    if (!confirm("Delete this field? Crop plans on it will keep their history.")) return;
    setDeletingId(id);
    try {
      await api(`/api/farms/${farmId}/fields/${id}`, "DELETE");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete field");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Fields ({fields.length})
        </h2>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showAdd ? "Close" : "＋ Add field"}
        </button>
      </div>

      {showAdd && (
        <Card>
          <FieldForm farmId={farmId} onDone={() => setShowAdd(false)} />
        </Card>
      )}

      {fields.length === 0 && !showAdd ? (
        <EmptyState
          emoji="🗺️"
          title="No fields yet"
          body="Divide your farm into fields to track what grows where."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <Card key={f.id}>
              {editingId === f.id ? (
                <FieldForm
                  farmId={farmId}
                  initial={f}
                  onDone={() => setEditingId(null)}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-extrabold tracking-tight text-neutral-900">
                        {f.name}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-500">
                        {f.size_hectares != null
                          ? `${Number(f.size_hectares).toLocaleString()} ha`
                          : "Size not set"}
                        {f.soil_type ? ` · ${f.soil_type} soil` : ""}
                      </p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                      🗺️
                    </span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => setEditingId(f.id)}
                      className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold text-neutral-700 transition active:scale-[0.97]"
                    >
                      Edit
                    </button>
                    <DangerButton
                      onClick={() => remove(f.id)}
                      disabled={deletingId === f.id}
                      className="!px-4 !py-2"
                    >
                      {deletingId === f.id ? "Deleting…" : "Delete"}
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
