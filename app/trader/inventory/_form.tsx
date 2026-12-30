"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { koboToNaira } from "@/lib/money";
import { ui } from "../_ui";

interface Supplier {
  id: string;
  name: string;
}

export interface ItemFormValue {
  id?: string;
  name: string;
  sku: string;
  unit: string;
  reorder_level: number;
  selling_price_kobo: number;
  supplier_id: string | null;
  expiry_date: string | null;
  is_active: boolean;
}

/** Shared item create/edit form. `initial` provided on edit; omitted on create. */
export function ItemForm({
  biz,
  initial,
}: {
  biz: string;
  initial?: ItemFormValue;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [sku, setSku] = useState(initial?.sku ?? "");
  const [unit, setUnit] = useState(initial?.unit ?? "kg");
  const [reorderLevel, setReorderLevel] = useState(String(initial?.reorder_level ?? 0));
  const [price, setPrice] = useState(
    initial ? String(koboToNaira(initial.selling_price_kobo)) : ""
  );
  const [supplierId, setSupplierId] = useState(initial?.supplier_id ?? "");
  const [expiry, setExpiry] = useState(initial?.expiry_date ?? "");
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/trader/purchases?biz=${biz}&mode=suppliers`);
        const json = await res.json();
        if (res.ok) setSuppliers(json.suppliers ?? []);
      } catch {
        /* suppliers optional */
      }
    })();
  }, [biz]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        unit: unit.trim() || "kg",
        reorder_level: Number(reorderLevel),
        selling_price: price === "" ? 0 : price,
        supplier_id: supplierId || null,
        expiry_date: expiry || null,
        is_active: isActive,
        ...(initial?.id ? {} : { sku: sku.trim() }),
      };
      const url = initial?.id
        ? `/api/trader/items/${initial.id}?biz=${biz}`
        : `/api/trader/items?biz=${biz}`;
      const res = await fetch(url, {
        method: initial?.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not save item");
      const id = initial?.id ?? json.item?.id;
      router.push(`/trader/inventory/${id}?biz=${biz}`);
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Could not save item");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <div className={ui.error}>{error}</div>}
      <div>
        <label className={ui.label}>Item name</label>
        <input
          className={ui.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Maize (white)"
          required
        />
      </div>
      {!initial && (
        <div>
          <label className={ui.label}>SKU (unique)</label>
          <input
            className={ui.input}
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="e.g. MZ-WHT-50KG"
            required
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={ui.label}>Unit</label>
          <input
            className={ui.input}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="kg"
          />
        </div>
        <div>
          <label className={ui.label}>Reorder level</label>
          <input
            className={ui.input}
            type="number"
            min="0"
            step="any"
            value={reorderLevel}
            onChange={(e) => setReorderLevel(e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className={ui.label}>Selling price (₦)</label>
        <input
          className={ui.input}
          type="number"
          min="0"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="0.00"
        />
      </div>
      <div>
        <label className={ui.label}>Supplier (optional)</label>
        <select
          className={ui.input}
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
        >
          <option value="">— None —</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={ui.label}>Expiry date (optional)</label>
        <input
          className={ui.input}
          type="date"
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
        />
      </div>
      {initial && (
        <label className="flex items-center gap-3 text-sm font-bold text-neutral-800">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-5 w-5 accent-green-700"
          />
          Item is active
        </label>
      )}
      <button type="submit" disabled={saving} className={ui.btnPrimary}>
        {saving ? "Saving…" : initial ? "Save changes" : "Create item"}
      </button>
    </form>
  );
}
