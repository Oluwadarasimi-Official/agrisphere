"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, StatusPill, EmptyState, BizMissing } from "../_ui";

interface Purchase {
  id: string;
  total_kobo: number;
  amount_paid_kobo: number;
  status: string;
  notes: string | null;
  created_at: string;
  supplier_id: string | null;
  as_suppliers: { name: string } | null;
}

const FILTERS = ["all", "paid", "partial", "unpaid"] as const;

function PurchasesInner() {
  const biz = useBizId();
  const router = useRouter();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const load = useCallback(async () => {
    if (!biz) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/trader/purchases?biz=${encodeURIComponent(biz)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load purchases");
      setPurchases(data.purchases ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [biz]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      filter === "all"
        ? purchases
        : purchases.filter((p) => p.status === filter),
    [purchases, filter]
  );

  const totals = useMemo(() => {
    const total = purchases.reduce((s, p) => s + Number(p.total_kobo), 0);
    const owed = purchases.reduce(
      (s, p) => s + (Number(p.total_kobo) - Number(p.amount_paid_kobo)),
      0
    );
    return { total, owed };
  }, [purchases]);

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="Stock in"
          title="Purchases"
          subtitle="Record supplier purchases — stock lands in inventory automatically."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <div className={ui.stat}>
          <p className={ui.statNumber}>{formatNaira(totals.total)}</p>
          <p className={ui.statLabel}>Total purchases</p>
        </div>
        <div className={ui.stat}>
          <p className={`${ui.statNumber} !text-amber-600`}>
            {formatNaira(totals.owed)}
          </p>
          <p className={ui.statLabel}>Still owed to suppliers</p>
        </div>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`${ui.chip} ${filter === f ? ui.chipActive : ""} capitalize`}
          >
            {f}
          </button>
        ))}
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${ui.card} h-28 animate-pulse`} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          emoji="🧾"
          title="No purchases yet"
          body="Tap New purchase to record your first supplier order."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const balance = Number(p.total_kobo) - Number(p.amount_paid_kobo);
            return (
              <div key={p.id} className={ui.card}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[17px] font-extrabold text-neutral-900">
                      {p.as_suppliers?.name ?? "Walk-in supplier"}
                    </p>
                    <p className={`${ui.muted} mt-0.5`}>
                      {new Date(p.created_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {p.notes ? ` · ${p.notes}` : ""}
                    </p>
                  </div>
                  <StatusPill status={p.status} />
                </div>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className="text-lg font-black text-green-700">
                      {formatNaira(p.total_kobo)}
                    </p>
                    <p className={ui.muted}>
                      Paid {formatNaira(p.amount_paid_kobo)}
                      {balance > 0 && ` · owes ${formatNaira(balance)}`}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Link
        href={`/trader/purchases/new?biz=${encodeURIComponent(biz)}`}
        className={`${ui.btnPrimary} fixed bottom-24 left-1/2 z-40 -translate-x-1/2 sm:bottom-10`}
      >
        ＋ New purchase
      </Link>
    </div>
  );
}

export default function PurchasesPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <PurchasesInner />
    </Suspense>
  );
}
