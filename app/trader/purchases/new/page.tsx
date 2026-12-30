"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { ui, PageHeader, BizMissing } from "../../_ui";

interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  location: string | null;
}

interface InvItem {
  id: string;
  name: string;
  sku: string;
  unit: string;
  selling_price_kobo: number;
}

interface Line {
  key: number;
  itemId: string;
  qty: string;
  unitCost: string;
}

const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "mobile_money", label: "Mobile money" },
];

function NewPurchaseInner() {
  const biz = useBizId();
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [items, setItems] = useState<InvItem[]>([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [supplierId, setSupplierId] = useState("");
  const [newSupplierName, setNewSupplierName] = useState("");
  const [newSupplierPhone, setNewSupplierPhone] = useState("");
  const [lines, setLines] = useState<Line[]>([
    { key: 0, itemId: "", qty: "", unitCost: "" },
  ]);
  const [amountPaid, setAmountPaid] = useState("");
  const [method, setMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!biz) return;
    (async () => {
      setLoadingLookups(true);
      try {
        const [sRes, iRes] = await Promise.all([
          fetch(`/api/trader/purchases?biz=${encodeURIComponent(biz)}&mode=suppliers`),
          fetch(`/api/trader/purchases?biz=${encodeURIComponent(biz)}&mode=items`),
        ]);
        const s = await sRes.json();
        const i = await iRes.json();
        if (!sRes.ok) throw new Error(s.error ?? "Could not load suppliers");
        if (!iRes.ok) throw new Error(i.error ?? "Could not load items");
        setSuppliers(s.suppliers ?? []);
        setItems(i.items ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setLoadingLookups(false);
      }
    })();
  }, [biz]);

  const totals = useMemo(() => {
    let total = 0;
    for (const l of lines) {
      const qty = parseFloat(l.qty);
      const cost = parseFloat(l.unitCost.replace(/[₦,\s]/g, ""));
      if (Number.isFinite(qty) && qty > 0 && Number.isFinite(cost) && cost >= 0) {
        total += qty * cost;
      }
    }
    return total;
  }, [lines]);

  const addLine = () =>
    setLines((ls) => [
      ...ls,
      { key: Math.max(...ls.map((l) => l.key)) + 1, itemId: "", qty: "", unitCost: "" },
    ]);
  const removeLine = (key: number) =>
    setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : ls));
  const patchLine = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const submit = async () => {
    if (!biz) return;
    setError(null);
    try {
      const parsedLines = lines.map((l, idx) => {
        if (!l.itemId) throw new Error(`Line ${idx + 1}: choose an item`);
        const qty = parseFloat(l.qty);
        if (!Number.isFinite(qty) || qty <= 0)
          throw new Error(`Line ${idx + 1}: enter a valid quantity`);
        const unitCostKobo = nairaToKobo(l.unitCost || "0");
        return { itemId: l.itemId, qty, unitCostKobo };
      });

      setSubmitting(true);
      const res = await fetch(
        `/api/trader/purchases?biz=${encodeURIComponent(biz)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            supplierId: supplierId || null,
            newSupplier:
              !supplierId && newSupplierName.trim()
                ? {
                    name: newSupplierName.trim(),
                    phone: newSupplierPhone.trim() || undefined,
                  }
                : null,
            notes: notes.trim() || null,
            amountPaidKobo: amountPaid.trim() ? nairaToKobo(amountPaid) : 0,
            paymentMethod: method,
            items: parsedLines,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save purchase");
      router.push(`/trader/purchases?biz=${encodeURIComponent(biz)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSubmitting(false);
    }
  };

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="Stock in"
          title="New purchase"
          subtitle="Stock is added to inventory automatically when you save."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {/* Supplier */}
      <section className={`${ui.card} mb-4`}>
        <h2 className={`${ui.sectionTitle} mb-3`}>Supplier</h2>
        <label className={ui.label}>Choose supplier</label>
        <select
          className={ui.input}
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          disabled={loadingLookups}
        >
          <option value="">— Walk-in / add new below —</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {!supplierId && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ui.label}>New supplier name</label>
              <input
                className={ui.input}
                placeholder="e.g. Alhaji Musa Farms"
                value={newSupplierName}
                onChange={(e) => setNewSupplierName(e.target.value)}
              />
            </div>
            <div>
              <label className={ui.label}>Phone (optional)</label>
              <input
                className={ui.input}
                placeholder="080…"
                value={newSupplierPhone}
                onChange={(e) => setNewSupplierPhone(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      {/* Line items */}
      <section className={`${ui.card} mb-4`}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className={ui.sectionTitle}>Items</h2>
          <button onClick={addLine} className={ui.btnIcon}>
            ＋ Add item
          </button>
        </div>
        {items.length === 0 && !loadingLookups && (
          <p className={`${ui.muted} mb-3`}>
            No inventory items yet — add items in Inventory first.
          </p>
        )}
        <div className="space-y-3">
          {lines.map((l, idx) => (
            <div
              key={l.key}
              className="rounded-3xl border border-neutral-100 bg-neutral-50/60 p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-extrabold text-neutral-700">
                  Item {idx + 1}
                </p>
                {lines.length > 1 && (
                  <button
                    onClick={() => removeLine(l.key)}
                    className="text-sm font-bold text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              <label className={ui.label}>Inventory item</label>
              <select
                className={ui.input}
                value={l.itemId}
                onChange={(e) => patchLine(l.key, { itemId: e.target.value })}
              >
                <option value="">— Choose item —</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.unit})
                  </option>
                ))}
              </select>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className={ui.label}>Qty</label>
                  <input
                    className={ui.input}
                    inputMode="decimal"
                    placeholder="0"
                    value={l.qty}
                    onChange={(e) => patchLine(l.key, { qty: e.target.value })}
                  />
                </div>
                <div>
                  <label className={ui.label}>Unit cost (₦)</label>
                  <input
                    className={ui.input}
                    inputMode="decimal"
                    placeholder="0.00"
                    value={l.unitCost}
                    onChange={(e) => patchLine(l.key, { unitCost: e.target.value })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
          <p className="font-bold text-neutral-600">Total</p>
          <p className="text-2xl font-black text-green-700">
            {formatNaira(Math.round(totals * 100))}
          </p>
        </div>
      </section>

      {/* Payment */}
      <section className={`${ui.card} mb-6`}>
        <h2 className={`${ui.sectionTitle} mb-3`}>Payment</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={ui.label}>Amount paid now (₦)</label>
            <input
              className={ui.input}
              inputMode="decimal"
              placeholder="0.00"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
            />
            <p className={ui.muted + " mt-1"}>
              Leave empty if nothing is paid — the balance becomes a supplier debt.
            </p>
          </div>
          <div>
            <label className={ui.label}>Method</label>
            <select
              className={ui.input}
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3">
          <label className={ui.label}>Notes (optional)</label>
          <textarea
            className={`${ui.input} min-h-[80px]`}
            placeholder="e.g. Paid via transfer, receipt #123"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </section>

      <button
        onClick={submit}
        disabled={submitting || loadingLookups}
        className={`${ui.btnPrimary} w-full`}
      >
        {submitting ? "Saving…" : "Save purchase"}
      </button>
    </div>
  );
}

export default function NewPurchasePage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <NewPurchaseInner />
    </Suspense>
  );
}
