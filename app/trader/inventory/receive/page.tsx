"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, BizMissing } from "../../_ui";

interface Item {
  id: string;
  name: string;
  sku: string;
  unit: string;
  on_hand: number;
}

function ReceiveInner() {
  const biz = useBizId();
  const router = useRouter();
  const sp = useSearchParams();
  const [items, setItems] = useState<Item[]>([]);
  const [itemId, setItemId] = useState(sp.get("item") ?? "");
  const [q, setQ] = useState("");
  const [qty, setQty] = useState("");
  const [cost, setCost] = useState("");
  const [expiry, setExpiry] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!biz) return;
    (async () => {
      const res = await fetch(`/api/trader/items?biz=${biz}`);
      const json = await res.json();
      if (res.ok) {
        const raw = (json.items ?? []) as (Item & { is_active: boolean })[];
        setItems(raw.filter((i) => i.is_active));
      }
    })();
  }, [biz]);

  if (!biz) return <BizMissing />;

  const selected = items.find((i) => i.id === itemId);
  const filtered = q
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(q.toLowerCase()) ||
          i.sku.toLowerCase().includes(q.toLowerCase())
      )
    : items;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId) {
      setError("Choose an item");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/trader/stock/receive?biz=${biz}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: itemId,
          qty: Number(qty),
          unit_cost: cost === "" ? 0 : cost,
          expiry_date: expiry || null,
          note: note.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not receive stock");
      setDone(true);
      setTimeout(() => router.push(`/trader/inventory/${itemId}?biz=${biz}`), 1200);
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Could not receive stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={ui.page}>
      <PageHeader eyebrow="Trader" title="Receive Stock" subtitle="Add newly purchased stock." />
      <Link href={`/trader/inventory?biz=${biz}`} className={`${ui.btnIcon} mb-4`}>
        ← Inventory
      </Link>
      <div className={ui.card}>
        {done ? (
          <div className={ui.success}>✅ Stock received successfully.</div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && <div className={ui.error}>{error}</div>}
            <div>
              <label className={ui.label}>Item</label>
              <input
                className={`${ui.input} mb-2`}
                placeholder="Search items…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <select
                className={ui.input}
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                required
              >
                <option value="">— Choose item —</option>
                {filtered.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.sku}) — {i.on_hand} {i.unit} on hand
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={ui.label}>
                  Quantity{selected ? ` (${selected.unit})` : ""}
                </label>
                <input
                  className={ui.input}
                  type="number"
                  min="0"
                  step="any"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="0"
                  required
                />
              </div>
              <div>
                <label className={ui.label}>Unit cost (₦)</label>
                <input
                  className={ui.input}
                  type="number"
                  min="0"
                  step="0.01"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="0.00"
                />
              </div>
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
            <div>
              <label className={ui.label}>Note (optional)</label>
              <input
                className={ui.input}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. From supplier invoice #123"
              />
            </div>
            <button type="submit" disabled={saving} className={ui.btnPrimary}>
              {saving ? "Receiving…" : "📥 Receive stock"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ReceivePage() {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <ReceiveInner />
    </Suspense>
  );
}
