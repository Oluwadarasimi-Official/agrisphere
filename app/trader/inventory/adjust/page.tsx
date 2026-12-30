"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { ui, PageHeader, BizMissing } from "../../_ui";

interface Item {
  id: string;
  name: string;
  sku: string;
  unit: string;
  on_hand: number;
}

const REASONS = [
  { key: "adjustment", label: "Adjustment", emoji: "⚖️" },
  { key: "damage", label: "Damaged", emoji: "💔" },
  { key: "spoilage", label: "Spoiled", emoji: "🗑️" },
] as const;

function AdjustInner() {
  const biz = useBizId();
  const router = useRouter();
  const sp = useSearchParams();
  const [items, setItems] = useState<Item[]>([]);
  const [itemId, setItemId] = useState(sp.get("item") ?? "");
  const [q, setQ] = useState("");
  const [qty, setQty] = useState(""); // signed: negative removes, positive adds
  const [reason, setReason] = useState<(typeof REASONS)[number]["key"]>("adjustment");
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
    const signed = Number(qty);
    if (!Number.isFinite(signed) || signed === 0) {
      setError("Enter a non-zero quantity (negative removes stock, positive adds)");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/trader/stock/adjust?biz=${biz}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: itemId,
          qty: signed,
          reason,
          note: note.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not adjust stock");
      setDone(true);
      setTimeout(() => router.push(`/trader/inventory/${itemId}?biz=${biz}`), 1200);
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Could not adjust stock");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Trader"
        title="Adjust Stock"
        subtitle="Damage, spoilage or manual count corrections."
      />
      <Link href={`/trader/inventory?biz=${biz}`} className={`${ui.btnIcon} mb-4`}>
        ← Inventory
      </Link>
      <div className={ui.card}>
        {done ? (
          <div className={ui.success}>✅ Stock adjusted successfully.</div>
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
            <div>
              <label className={ui.label}>Reason</label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {REASONS.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setReason(r.key)}
                    className={`${ui.chip} ${reason === r.key ? ui.chipActive : ""}`}
                  >
                    {r.emoji} {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={ui.label}>
                Quantity (signed){selected ? ` — ${selected.unit}` : ""}
              </label>
              <input
                className={ui.input}
                type="number"
                step="any"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="-5 removes, +5 adds"
                required
              />
              <p className={`${ui.muted} mt-1`}>
                Negative removes stock (consumes oldest batches first). Positive
                adds stock as a zero-cost batch.
              </p>
            </div>
            <div>
              <label className={ui.label}>Note (optional)</label>
              <input
                className={ui.input}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Damaged in transit"
              />
            </div>
            <button type="submit" disabled={saving} className={ui.btnPrimary}>
              {saving ? "Adjusting…" : "⚖️ Apply adjustment"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AdjustPage() {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <AdjustInner />
    </Suspense>
  );
}
