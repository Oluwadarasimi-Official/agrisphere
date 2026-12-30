"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, EmptyState, BizMissing } from "../_ui";

interface ReturnRow {
  id: string;
  reason: string | null;
  totalRefundKobo: number;
  createdAt: string;
  saleId: string;
  saleNumber: string;
  customerName: string | null;
  itemCount: number;
}

function ReturnsInner() {
  const biz = useBizId();
  const router = useRouter();
  const [returns, setReturns] = useState<ReturnRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!biz) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/trader/returns?biz=${encodeURIComponent(biz)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load returns");
      setReturns(data.returns ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [biz]);

  useEffect(() => {
    load();
  }, [load]);

  const totalRefunded = useMemo(
    () => returns.reduce((s, r) => s + Number(r.totalRefundKobo), 0),
    [returns]
  );

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="After sales"
          title="Returns"
          subtitle="Handle customer returns and refunds."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3">
        <div className={ui.stat}>
          <p className={ui.statNumber}>{returns.length}</p>
          <p className={ui.statLabel}>Returns recorded</p>
        </div>
        <div className={ui.stat}>
          <p className={ui.statNumber}>{formatNaira(totalRefunded)}</p>
          <p className={ui.statLabel}>Total refunded</p>
        </div>
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${ui.card} h-28 animate-pulse`} />
          ))}
        </div>
      ) : returns.length === 0 ? (
        <EmptyState
          emoji="↩️"
          title="No returns yet"
          body="When a customer brings items back, record it here."
        />
      ) : (
        <div className="space-y-3">
          {returns.map((r) => (
            <div key={r.id} className={ui.card}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-green-600">
                    {r.saleNumber}
                  </p>
                  <p className="mt-0.5 truncate text-[16px] font-extrabold text-neutral-900">
                    {r.customerName ?? "Customer"}
                  </p>
                  <p className={`${ui.muted} mt-0.5`}>
                    {r.itemCount} item{r.itemCount === 1 ? "" : "s"} ·{" "}
                    {new Date(r.createdAt).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                    {r.reason ? ` · ${r.reason}` : ""}
                  </p>
                </div>
                <p className="shrink-0 text-lg font-black text-red-600">
                  {formatNaira(r.totalRefundKobo)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Link
        href={`/trader/returns/new?biz=${encodeURIComponent(biz)}`}
        className={`${ui.btnPrimary} fixed bottom-24 left-1/2 z-40 -translate-x-1/2 sm:bottom-10`}
      >
        ↩️ New return
      </Link>
    </div>
  );
}

export default function ReturnsPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <ReturnsInner />
    </Suspense>
  );
}
