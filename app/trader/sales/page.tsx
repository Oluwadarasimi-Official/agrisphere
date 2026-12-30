"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, EmptyState, BizMissing, StatusPill } from "../_ui";

interface Sale {
  id: string;
  sale_number: string;
  customer_name: string | null;
  net_kobo: number;
  amount_paid_kobo: number;
  payment_status: string;
  payment_method: string | null;
  created_at: string;
}

function SalesInner() {
  const biz = useBizId();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    if (!biz) return;
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams({ biz });
      if (from) sp.set("from", from);
      if (to) sp.set("to", to);
      if (q.trim()) sp.set("q", q.trim());
      const res = await fetch(`/api/trader/sales?${sp}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load sales");
      setSales(json.sales ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sales");
    } finally {
      setLoading(false);
    }
  }, [biz, from, to, q]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  if (!biz) return <BizMissing />;

  const total = sales.reduce((s, x) => s + Number(x.net_kobo), 0);

  return (
    <div className={ui.page}>
      <PageHeader eyebrow="Trader" title="Sales" subtitle="Sales history & receipts." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/trader/sales/new?biz=${biz}`} className={ui.btnPrimary}>
          🧾 Record sale
        </Link>
        <a
          href={`/api/trader/sales/export?biz=${biz}${from ? `&from=${from}` : ""}${to ? `&to=${to}` : ""}`}
          className={ui.btnSecondary}
        >
          ⬇️ Export CSV
        </a>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          className={ui.input}
          placeholder="Search number or customer…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <input
          className={ui.input}
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <input
          className={ui.input}
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      <div className={`${ui.stat} mb-4`}>
        <p className={ui.statNumber}>{formatNaira(total)}</p>
        <p className={ui.statLabel}>
          {sales.length} sale{sales.length === 1 ? "" : "s"} in range
        </p>
      </div>

      {loading ? (
        <div className={`${ui.card} py-12 text-center`}>
          <p className={ui.muted}>Loading sales…</p>
        </div>
      ) : sales.length === 0 ? (
        <EmptyState emoji="🧾" title="No sales yet" body="Record your first sale to see it here." />
      ) : (
        <div className="space-y-2">
          {sales.map((s) => (
            <Link
              key={s.id}
              href={`/trader/sales/${s.id}?biz=${biz}`}
              className={`${ui.card} block transition hover:shadow-lg active:scale-[0.99]`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-neutral-900">{s.sale_number}</p>
                  <p className={ui.muted}>
                    {new Date(s.created_at).toLocaleString()} · {s.customer_name ?? "Walk-in"}
                  </p>
                </div>
                <StatusPill status={s.payment_status} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <p className="text-lg font-black text-green-700">
                  {formatNaira(s.net_kobo)}
                </p>
                <p className={ui.muted}>
                  Paid {formatNaira(s.amount_paid_kobo)} · {s.payment_method?.replace("_", " ") ?? ""}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SalesPage() {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <SalesInner />
    </Suspense>
  );
}
