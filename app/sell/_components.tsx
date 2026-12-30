"use client";

import { useCallback, useEffect, useState } from "react";
import { formatNaira } from "@/lib/money";
import { koboToNaira, nairaToKobo } from "@/lib/money";

export interface SellCategory {
  id: string;
  name: string;
  slug: string;
}

interface Listing {
  id: string;
  title: string;
  description: string | null;
  price_kobo: number;
  unit: string;
  stock: number;
  location: string | null;
  image_url: string | null;
  category_id: string | null;
  is_active: boolean;
  category: { name: string } | null;
}

const inputCls =
  "w-full rounded-2xl bg-gray-50 px-4 py-3 text-[15px] outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-green-500";
const labelCls =
  "mb-1.5 block text-xs font-bold uppercase tracking-[0.15em] text-green-700";

const EMPTY_FORM = {
  title: "",
  category_id: "",
  description: "",
  priceNaira: "",
  unit: "",
  stock: "",
  location: "",
  image_url: "",
};

type FormState = typeof EMPTY_FORM;

function ProductForm({
  categories,
  initial,
  editingId,
  onDone,
  onCancel,
}: {
  categories: SellCategory[];
  initial: FormState;
  editingId: string | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setForm(initial), [initial]);

  const set = (k: keyof FormState, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    let priceKobo: number;
    try {
      priceKobo = nairaToKobo(form.priceNaira);
    } catch {
      setError("Enter a valid price in naira.");
      return;
    }
    const stock = form.stock.trim() === "" ? 0 : Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number, 0 or more.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category_id: form.category_id || null,
        description: form.description.trim() || null,
        price_kobo: priceKobo,
        unit: form.unit.trim() || "item",
        stock,
        location: form.location.trim() || null,
        image_url: form.image_url.trim() || null,
      };
      const res = await fetch(
        editingId ? `/api/products/${editingId}` : "/api/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Could not save the listing");
      onDone();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Could not save the listing");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[1.75rem] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-gray-900">
          {editingId ? "Edit listing" : "New listing"}
        </h2>
        {editingId && (
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-bold text-gray-400"
          >
            Cancel ✕
          </button>
        )}
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="p-title" className={labelCls}>Title</label>
          <input
            id="p-title"
            className={inputCls}
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Fresh tomatoes"
            required
            maxLength={120}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="p-category" className={labelCls}>Category</label>
            <select
              id="p-category"
              className={inputCls}
              value={form.category_id}
              onChange={(e) => set("category_id", e.target.value)}
            >
              <option value="">— None —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="p-unit" className={labelCls}>Unit</label>
            <input
              id="p-unit"
              className={inputCls}
              value={form.unit}
              onChange={(e) => set("unit", e.target.value)}
              placeholder="kg, crate, bag…"
              maxLength={40}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="p-price" className={labelCls}>Price (₦)</label>
            <input
              id="p-price"
              className={inputCls}
              value={form.priceNaira}
              onChange={(e) => set("priceNaira", e.target.value)}
              placeholder="3,000"
              inputMode="decimal"
              required
            />
          </div>
          <div>
            <label htmlFor="p-stock" className={labelCls}>Stock</label>
            <input
              id="p-stock"
              className={inputCls}
              value={form.stock}
              onChange={(e) => set("stock", e.target.value)}
              placeholder="0"
              inputMode="numeric"
            />
          </div>
        </div>
        <div>
          <label htmlFor="p-location" className={labelCls}>Location</label>
          <input
            id="p-location"
            className={inputCls}
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="e.g. Ibadan"
            maxLength={120}
          />
        </div>
        <div>
          <label htmlFor="p-image" className={labelCls}>Image URL (optional)</label>
          <input
            id="p-image"
            className={inputCls}
            value={form.image_url}
            onChange={(e) => set("image_url", e.target.value)}
            placeholder="https://…"
            inputMode="url"
          />
        </div>
        <div>
          <label htmlFor="p-desc" className={labelCls}>Description</label>
          <textarea
            id="p-desc"
            className={inputCls}
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Tell buyers about quality, harvest date, delivery…"
            maxLength={4000}
          />
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={saving}
        className="mt-4 w-full rounded-full bg-green-700 py-3.5 text-[16px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
      >
        {saving ? "Saving…" : editingId ? "Save changes" : "Publish listing"}
      </button>
    </form>
  );
}

/** Seller hub: listings table + create/edit form. */
export function SellerHub({ categories }: { categories: SellCategory[] }) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formInitial, setFormInitial] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products?mine=1&pageSize=100");
      const json = (await res.json()) as { items?: Listing[]; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not load listings");
      setListings(json.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load listings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (l: Listing) => {
    try {
      const res = await fetch(`/api/products/${l.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !l.is_active }),
      });
      if (!res.ok) throw new Error("Could not update listing");
      setListings((ls) =>
        ls.map((x) => (x.id === l.id ? { ...x, is_active: !x.is_active } : x))
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not update listing");
    }
  };

  const remove = async (l: Listing) => {
    if (!window.confirm(`Delete “${l.title}”? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/products/${l.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete listing");
      setListings((ls) => ls.filter((x) => x.id !== l.id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete listing");
    }
  };

  const startEdit = (l: Listing) => {
    setEditingId(l.id);
    setFormInitial({
      title: l.title,
      category_id: l.category_id ?? "",
      description: l.description ?? "",
      priceNaira: String(koboToNaira(l.price_kobo)),
      unit: l.unit,
      stock: String(l.stock),
      location: l.location ?? "",
      image_url: l.image_url ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onDone = () => {
    setEditingId(null);
    setFormInitial(EMPTY_FORM);
    load();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div>
      <ProductForm
        categories={categories}
        initial={formInitial}
        editingId={editingId}
        onDone={onDone}
        onCancel={() => {
          setEditingId(null);
          setFormInitial(EMPTY_FORM);
        }}
      />

      <h2 className="mb-3 mt-8 text-xl font-extrabold text-gray-900">
        My listings ({listings.length})
      </h2>
      {error && (
        <p className="mb-3 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-[1.75rem] bg-white shadow-sm" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <p className="rounded-[1.75rem] bg-white p-8 text-center text-gray-500 shadow-sm">
          No listings yet — publish your first one above. 🌱
        </p>
      ) : (
        <div className="space-y-3">
          {listings.map((l) => (
            <div
              key={l.id}
              className={`rounded-[1.75rem] bg-white p-4 shadow-sm ${
                l.is_active ? "" : "opacity-60"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-bold text-gray-900">{l.title}</p>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {l.category?.name ?? "Uncategorized"} · Stock: {l.stock}
                  </p>
                  <p className="mt-0.5 text-[15px] font-extrabold text-green-700">
                    {formatNaira(l.price_kobo)}
                    <span className="text-xs font-bold"> / {l.unit}</span>
                  </p>
                </div>
                <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-bold text-gray-500">
                  <input
                    type="checkbox"
                    checked={l.is_active}
                    onChange={() => toggleActive(l)}
                    className="h-5 w-5 accent-green-700"
                    aria-label={`Toggle ${l.title} active`}
                  />
                  {l.is_active ? "Live" : "Hidden"}
                </label>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(l)}
                  className="flex-1 rounded-full bg-gray-100 py-2.5 text-sm font-bold text-gray-700"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(l)}
                  className="flex-1 rounded-full border-2 border-red-200 py-2.5 text-sm font-bold text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
