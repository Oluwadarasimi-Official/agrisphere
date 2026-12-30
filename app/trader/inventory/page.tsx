"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, EmptyState, BizMissing, StatusPill } from "../_ui";

interface Item {
  id: string;
  name: string;
  sku: string;
  unit: string;
  reorder_level: number;
  selling_price_kobo: number;
  is_active: boolean;
  on_hand: number;
}

function fmtQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function InventoryInner() {
  const biz = useBizId();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "active">("all");

  const load = useCallback(async () => {
    if (!biz) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/trader/items?biz=${biz}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load items");
      setItems(json.items ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load items");
    } finally {
      setLoading(false);
    }
  }, [biz]);

  useEffect(() => {
    load();
  }, [load]);

  if (!biz) return <BizMissing />;

  const visible = items.filter((i) => {
    if (q && !i.name.toLowerCase().includes(q.toLowerCase()) && !i.sku.toLowerCase().includes(q.toLowerCase())) {
      return false;
    }
    if (filter === "low") return i.is_active && i.on_hand <= Number(i.reorder_level);
    if (filter === "active") return i.is_active;
    return true;
  });

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Trader"
        title="Inventory"
        subtitle="Stock levels, prices and reorder alerts."
      />

      <div className="mb-4 flex gap-2">
        <input
          className={ui.input}
          placeholder="Search name or SKU…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["all", "All"],
            ["low", "Low stock"],
            ["active", "Active"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`${ui.chip} ${filter === key ? ui.chipActive : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/trader/inventory/new?biz=${biz}`} className={ui.btnPrimary}>
          ＋ New item
        </Link>
        <Link href={`/trader/inventory/receive?biz=${biz}`} className={ui.btnSecondary}>
          📥 Receive stock
        </Link>
        <Link href={`/trader/inventory/adjust?biz=${biz}`} className={ui.btnSecondary}>
          ⚖️ Adjust
        </Link>
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {loading ? (
        <div className={`${ui.card} py-12 text-center`}>
          <p className={`${ui.muted}`}>Loading items…</p>
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          emoji="📦"
          title="No items yet"
          body="Add your first inventory item to start tracking stock."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((i) => {
            const low = i.is_active && i.on_hand <= Number(i.reorder_level);
            return (
              <Link
                key={i.id}
                href={`/trader/inventory/${i.id}?biz=${biz}`}
                className={`${ui.card} block transition hover:shadow-lg active:scale-[0.99]`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-extrabold text-neutral-900">
                      {i.name}
                    </p>
                    <p className={ui.muted}>
                      {i.sku} · {i.unit}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {low ? (
                      <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-red-700">
                        Low stock
                      </span>
                    ) : !i.is_active ? (
                      <StatusPill status="inactive" />
                    ) : null}
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className={`text-2xl font-black ${low ? "text-red-600" : "text-green-700"}`}>
                      {fmtQty(i.on_hand)}
                    </p>
                    <p className={ui.statLabel}>on hand</p>
                  </div>
                  <p className="font-extrabold text-neutral-900">
                    {formatNaira(i.selling_price_kobo)}
                    <span className="text-sm font-medium text-neutral-500"> / {i.unit}</span>
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function InventoryPage() {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <InventoryInner />
    </Suspense>
  );
}
