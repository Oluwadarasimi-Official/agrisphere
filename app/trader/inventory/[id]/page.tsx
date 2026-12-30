"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, BizMissing, EmptyState } from "../../_ui";
import { ItemForm, type ItemFormValue } from "../_form";

interface Batch {
  id: string;
  quantity: number;
  remaining_qty: number;
  total_cost_kobo: number;
  remaining_cost_kobo: number;
  received_at: string;
  expiry_date: string | null;
}

function fmtQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function ItemDetailInner({ id }: { id: string }) {
  const biz = useBizId();
  const [item, setItem] = useState<ItemFormValue | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [onHand, setOnHand] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!biz) return;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/trader/items/${id}?biz=${biz}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Item not found");
        setItem(json.item);
        setBatches(json.batches ?? []);
        setOnHand(json.item?.on_hand ?? 0);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load item");
      } finally {
        setLoading(false);
      }
    })();
  }, [biz, id]);

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      <Link href={`/trader/inventory?biz=${biz}`} className={`${ui.btnIcon} mb-4`}>
        ← Inventory
      </Link>

      {loading ? (
        <div className={`${ui.card} py-12 text-center`}>
          <p className={ui.muted}>Loading…</p>
        </div>
      ) : error || !item ? (
        <div className={ui.error}>{error ?? "Item not found"}</div>
      ) : (
        <>
          <PageHeader
            eyebrow={`SKU ${item.sku}`}
            title={item.name}
            subtitle={`${fmtQty(onHand)} ${item.unit} on hand`}
          />

          {!editing ? (
            <>
              <div className={ui.card}>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className={ui.statLabel}>Selling price</p>
                    <p className="text-xl font-extrabold text-neutral-900">
                      {formatNaira(item.selling_price_kobo)} <span className="text-sm font-medium text-neutral-500">/ {item.unit}</span>
                    </p>
                  </div>
                  <div>
                    <p className={ui.statLabel}>Reorder level</p>
                    <p className="text-xl font-extrabold text-neutral-900">
                      {fmtQty(item.reorder_level)} {item.unit}
                    </p>
                  </div>
                  <div>
                    <p className={ui.statLabel}>On hand</p>
                    <p className={`text-xl font-extrabold ${onHand <= item.reorder_level ? "text-red-600" : "text-green-700"}`}>
                      {fmtQty(onHand)} {item.unit}
                    </p>
                  </div>
                  <div>
                    <p className={ui.statLabel}>Expiry</p>
                    <p className="text-xl font-extrabold text-neutral-900">
                      {item.expiry_date ?? "—"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => setEditing(true)} className={ui.btnPrimary}>
                    ✏️ Edit item
                  </button>
                  <Link href={`/trader/inventory/receive?biz=${biz}&item=${item.id}`} className={ui.btnSecondary}>
                    📥 Receive
                  </Link>
                  <Link href={`/trader/inventory/adjust?biz=${biz}&item=${item.id}`} className={ui.btnSecondary}>
                    ⚖️ Adjust
                  </Link>
                </div>
              </div>

              <h2 className={`${ui.sectionTitle} mb-2 mt-6`}>Batches</h2>
              {batches.length === 0 ? (
                <EmptyState emoji="📭" title="No batches" body="Receive stock to create batches." />
              ) : (
                <div className="space-y-2">
                  {batches.map((b) => (
                    <div key={b.id} className={ui.card}>
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-neutral-900">
                          {fmtQty(Number(b.remaining_qty))} {item.unit} left
                        </p>
                        <p className={ui.muted}>
                          {new Date(b.received_at).toLocaleDateString()}
                        </p>
                      </div>
                      <p className={`${ui.muted} mt-1`}>
                        of {fmtQty(Number(b.quantity))} · value {formatNaira(b.remaining_cost_kobo)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className={ui.card}>
              <ItemForm biz={biz} initial={item} />
              <button
                onClick={() => setEditing(false)}
                className={`${ui.btnSecondary} mt-3`}
              >
                Cancel
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ItemDetailPage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <ItemDetailInner id={params.id} />
    </Suspense>
  );
}
