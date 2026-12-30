"use client";

import { useState } from "react";
import { formatNaira, koboToNaira } from "@/lib/money";
import { SERVICE_CATEGORIES, type ServiceRow } from "@/lib/services-logistics";

interface Props {
  initial: ServiceRow[];
}

const EMPTY = {
  title: "",
  category: "",
  description: "",
  price_naira: "",
  price_unit: "per job",
  location: "",
  is_active: true,
};

export default function ManageClient({ initial }: Props) {
  const [services, setServices] = useState<ServiceRow[]>(initial);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(initial.length === 0);

  const set = (k: keyof typeof EMPTY, v: string | boolean) =>
    setForm((f) => ({ ...f, [k]: v }));

  const startEdit = (s: ServiceRow) => {
    setEditingId(s.id);
    setForm({
      title: s.title,
      category: s.category,
      description: s.description ?? "",
      price_naira: String(koboToNaira(s.price_kobo)),
      price_unit: s.price_unit,
      location: s.location ?? "",
      is_active: s.is_active,
    });
    setShowForm(true);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setForm(EMPTY);
    setEditingId(null);
    setShowForm(false);
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const url = editingId ? `/api/services/${editingId}` : "/api/services";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      const saved: ServiceRow = data.service;
      setServices((list) =>
        editingId
          ? list.map((s) => (s.id === editingId ? { ...s, ...saved } : s))
          : [saved, ...list]
      );
      resetForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this service listing? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/services/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Delete failed");
      setServices((list) => list.filter((s) => s.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Delete failed");
    }
  };

  const toggleActive = async (s: ServiceRow) => {
    try {
      const res = await fetch(`/api/services/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !s.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      setServices((list) =>
        list.map((x) =>
          x.id === s.id ? { ...x, is_active: data.service.is_active } : x
        )
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "Update failed");
    }
  };

  return (
    <div className="space-y-5">
      {!showForm ? (
        <button onClick={() => setShowForm(true)} className="btn-primary w-full">
          ➕ List a new service
        </button>
      ) : (
        <form onSubmit={submit} className="glass space-y-4 p-5">
          <h2 className="section-title">
            {editingId ? "✏️ Edit service" : "➕ New service listing"}
          </h2>
          <div>
            <label className="label">Title</label>
            <input
              className="input"
              placeholder="e.g. Tractor ploughing (per hectare)"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Category</label>
            <select
              className="input"
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              required
            >
              <option value="">— Select category —</option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input min-h-[100px]"
              placeholder="What do you offer, coverage area, equipment used…"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Price (₦)</label>
              <input
                className="input"
                type="number"
                min="0"
                step="0.01"
                placeholder="15000"
                value={form.price_naira}
                onChange={(e) => set("price_naira", e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Price unit</label>
              <input
                className="input"
                placeholder="per job / per hectare / per day"
                value={form.price_unit}
                onChange={(e) => set("price_unit", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label">Location</label>
            <input
              className="input"
              placeholder="e.g. Ogbomoso, Oyo State"
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
            <input
              type="checkbox"
              className="h-4 w-4 accent-emerald-700"
              checked={form.is_active}
              onChange={(e) => set("is_active", e.target.checked)}
            />
            Listing is active (visible to everyone)
          </label>
          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              ⚠️ {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1" disabled={loading}>
              {loading ? "Saving…" : editingId ? "Save changes" : "Publish listing"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <h2 className="section-title">📋 My listings ({services.length})</h2>
      {services.length === 0 ? (
        <div className="glass p-8 text-center text-sm text-emerald-900/60">
          You haven&apos;t listed any services yet.
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((s) => (
            <div key={s.id} className="glass p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-extrabold text-emerald-950">{s.title}</p>
                  <p className="mt-0.5 text-xs text-emerald-900/60">
                    {s.category} • {formatNaira(s.price_kobo)}{" "}
                    <span className="text-emerald-900/40">{s.price_unit}</span>
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                    s.is_active
                      ? "border-emerald-200 bg-emerald-100 text-emerald-900"
                      : "border-amber-200 bg-amber-100 text-amber-900"
                  }`}
                >
                  {s.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => startEdit(s)}
                  className="btn-secondary !py-1.5 !px-4 text-sm"
                >
                  ✏️ Edit
                </button>
                <button
                  onClick={() => toggleActive(s)}
                  className="btn-secondary !py-1.5 !px-4 text-sm"
                >
                  {s.is_active ? "⏸️ Deactivate" : "▶️ Activate"}
                </button>
                <button
                  onClick={() => remove(s.id)}
                  className="btn-danger !py-1.5 !px-4 text-sm"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
