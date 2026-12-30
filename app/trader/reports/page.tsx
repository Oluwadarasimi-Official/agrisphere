"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, EmptyState, BizMissing } from "../_ui";

interface Summary {
  period: { from: string; to: string };
  pnl: {
    grossSalesKobo: number;
    discountsKobo: number;
    returnsKobo: number;
    netSalesKobo: number;
    cogsKobo: number;
    grossProfitKobo: number;
    expensesKobo: number;
    netProfitKobo: number;
  };
  dailySales: { date: string; grossKobo: number; netKobo: number }[];
  bestSellers: {
    itemId: string;
    name: string;
    unit: string;
    qty: number;
    revenueKobo: number;
  }[];
  expensesByCategory: { category: string; amountKobo: number }[];
  inventoryValuationKobo: number;
  debts: { customerKobo: number; supplierKobo: number };
  counts: { sales: number; returns: number; expenses: number };
}

type Preset = "today" | "week" | "month" | "custom";

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function presetRange(p: Preset): { from: string; to: string } {
  const t = new Date();
  const today = iso(t);
  if (p === "today") return { from: today, to: today };
  if (p === "week") {
    const d = new Date(t);
    d.setDate(d.getDate() - 6);
    return { from: iso(d), to: today };
  }
  return { from: today.slice(0, 8) + "01", to: today };
}

/** Hand-rolled SVG bar chart of daily net sales. */
function SalesChart({ data }: { data: Summary["dailySales"] }) {
  const W = 640;
  const H = 180;
  const pad = 8;
  const max = Math.max(...data.map((d) => d.netKobo), 1);
  const n = data.length;
  const bw = (W - pad * 2) / Math.max(n, 1);
  const barW = Math.max(2, bw * 0.62);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label="Daily sales chart"
    >
      {data.map((d, i) => {
        const h = Math.max(2, ((H - 40) * d.netKobo) / max);
        const x = pad + i * bw + (bw - barW) / 2;
        const y = H - 24 - h;
        return (
          <g key={d.date}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={h}
              rx={Math.min(6, barW / 2)}
              fill={d.netKobo > 0 ? "#16a34a" : "#e5e7eb"}
            >
              <title>
                {d.date}: {formatNaira(d.netKobo)}
              </title>
            </rect>
          </g>
        );
      })}
      {data.length > 0 && (
        <text x={pad} y={H - 6} fontSize="11" fill="#737373">
          {data[0].date}
        </text>
      )}
      {data.length > 1 && (
        <text
          x={W - pad}
          y={H - 6}
          fontSize="11"
          fill="#737373"
          textAnchor="end"
        >
          {data[data.length - 1].date}
        </text>
      )}
    </svg>
  );
}

function ReportsInner() {
  const biz = useBizId();
  const router = useRouter();
  const [preset, setPreset] = useState<Preset>("month");
  const [customFrom, setCustomFrom] = useState(iso(new Date()).slice(0, 8) + "01");
  const [customTo, setCustomTo] = useState(iso(new Date()));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const range = useMemo(
    () => (preset === "custom" ? { from: customFrom, to: customTo } : presetRange(preset)),
    [preset, customFrom, customTo]
  );

  const load = useCallback(async () => {
    if (!biz) return;
    if (!range.from || !range.to) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        biz,
        from: range.from,
        to: range.to,
      });
      const res = await fetch(`/api/trader/reports/summary?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load report");
      setSummary(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [biz, range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = async () => {
    if (!biz) return;
    setExporting(true);
    try {
      const qs = new URLSearchParams({
        biz,
        from: range.from,
        to: range.to,
      });
      const res = await fetch(`/api/trader/reports/export?${qs.toString()}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Export failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `agrisphere-sales-${range.from}-to-${range.to}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setExporting(false);
    }
  };

  if (!biz) return <BizMissing />;

  const pnl = summary?.pnl;
  const netPositive = (pnl?.netProfitKobo ?? 0) >= 0;
  const maxExpense = Math.max(
    ...((summary?.expensesByCategory ?? []).map((e) => e.amountKobo)),
    1
  );

  const statRows: { label: string; value: number; accent?: string }[] = pnl
    ? [
        { label: "Gross sales", value: pnl.grossSalesKobo },
        { label: "Discounts", value: pnl.discountsKobo },
        { label: "Returns", value: pnl.returnsKobo },
        { label: "Net sales", value: pnl.netSalesKobo },
        { label: "COGS", value: pnl.cogsKobo },
        { label: "Gross profit", value: pnl.grossProfitKobo },
        { label: "Expenses", value: pnl.expensesKobo },
      ]
    : [];

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="Finance"
          title="Reports"
          subtitle="Profit & loss, sales trends and stock value."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      {/* Period selector */}
      <div className="mb-3 flex gap-2 overflow-x-auto no-scrollbar">
        {(["today", "week", "month", "custom"] as Preset[]).map((p) => (
          <button
            key={p}
            onClick={() => setPreset(p)}
            className={`${ui.chip} ${preset === p ? ui.chipActive : ""} capitalize`}
          >
            {p === "week" ? "This week" : p === "month" ? "This month" : p}
          </button>
        ))}
      </div>
      {preset === "custom" && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div>
            <label className={ui.label}>From</label>
            <input
              type="date"
              className={ui.input}
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
          </div>
          <div>
            <label className={ui.label}>To</label>
            <input
              type="date"
              className={ui.input}
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
            />
          </div>
        </div>
      )}

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${ui.card} h-40 animate-pulse`} />
          ))}
        </div>
      ) : !summary || !pnl ? (
        <EmptyState emoji="📊" title="No data for this period" />
      ) : (
        <>
          {/* Net profit hero */}
          <div className={`${ui.card} mb-4 text-center !py-8`}>
            <p className={ui.eyebrow}>Net profit / loss</p>
            <p
              className={`mt-2 text-5xl font-black tracking-tight ${
                netPositive ? "text-green-600" : "text-red-600"
              }`}
            >
              {netPositive
                ? formatNaira(pnl.netProfitKobo)
                : "−" + formatNaira(-pnl.netProfitKobo)}
            </p>
            <p className={`${ui.muted} mt-2`}>
              {summary.period.from} → {summary.period.to} · {summary.counts.sales}{" "}
              sales · {summary.counts.returns} returns
            </p>
          </div>

          {/* P&L breakdown */}
          <section className={`${ui.card} mb-4`}>
            <h2 className={`${ui.sectionTitle} mb-3`}>Profit & loss</h2>
            <dl className="divide-y divide-neutral-100">
              {statRows.map((r) => (
                <div key={r.label} className="flex items-center justify-between py-2.5">
                  <dt className="text-[15px] font-semibold text-neutral-600">
                    {r.label}
                  </dt>
                  <dd className="text-[15px] font-black text-neutral-900">
                    {formatNaira(r.value)}
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between py-3">
                <dt className="text-base font-extrabold text-neutral-900">
                  Net profit
                </dt>
                <dd
                  className={`text-xl font-black ${netPositive ? "text-green-700" : "text-red-600"}`}
                >
                  {formatNaira(pnl.netProfitKobo)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Daily sales chart */}
          <section className={`${ui.card} mb-4`}>
            <h2 className={`${ui.sectionTitle} mb-3`}>Daily sales</h2>
            {summary.dailySales.every((d) => d.netKobo === 0) ? (
              <p className={ui.muted}>No sales in this period yet.</p>
            ) : (
              <SalesChart data={summary.dailySales} />
            )}
          </section>

          {/* Best sellers */}
          <section className={`${ui.card} mb-4`}>
            <h2 className={`${ui.sectionTitle} mb-3`}>Best-selling products</h2>
            {summary.bestSellers.length === 0 ? (
              <p className={ui.muted}>No sales in this period yet.</p>
            ) : (
              <ol className="space-y-2.5">
                {summary.bestSellers.map((b, i) => (
                  <li key={b.itemId} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-black text-green-800">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-extrabold text-neutral-900">
                        {b.name}
                      </p>
                      <p className={ui.muted}>
                        {b.qty} {b.unit} sold
                      </p>
                    </div>
                    <p className="shrink-0 text-[15px] font-black text-green-700">
                      {formatNaira(b.revenueKobo)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Expenses by category */}
          <section className={`${ui.card} mb-4`}>
            <h2 className={`${ui.sectionTitle} mb-3`}>Expenses by category</h2>
            {summary.expensesByCategory.length === 0 ? (
              <p className={ui.muted}>No expenses in this period.</p>
            ) : (
              <div className="space-y-3">
                {summary.expensesByCategory.map((e) => (
                  <div key={e.category}>
                    <div className="mb-1 flex items-center justify-between">
                      <p className="text-sm font-extrabold capitalize text-neutral-800">
                        {e.category}
                      </p>
                      <p className="text-sm font-black text-neutral-900">
                        {formatNaira(e.amountKobo)}
                      </p>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-green-600"
                        style={{ width: `${(e.amountKobo / maxExpense) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Stock value + debts */}
          <div className="mb-6 grid grid-cols-2 gap-3">
            <div className={ui.stat}>
              <p className={ui.statNumber}>
                {formatNaira(summary.inventoryValuationKobo)}
              </p>
              <p className={ui.statLabel}>Stock value (FIFO)</p>
            </div>
            <div className={ui.stat}>
              <p className={ui.statNumber}>{formatNaira(summary.debts.customerKobo)}</p>
              <p className={ui.statLabel}>Customers owe you</p>
            </div>
            <div className={ui.stat}>
              <p className={`${ui.statNumber} !text-amber-600`}>
                {formatNaira(summary.debts.supplierKobo)}
              </p>
              <p className={ui.statLabel}>You owe suppliers</p>
            </div>
            <div className={ui.stat}>
              <p className={ui.statNumber}>{formatNaira(pnl.expensesKobo)}</p>
              <p className={ui.statLabel}>Expenses (period)</p>
            </div>
          </div>

          <button
            onClick={exportCsv}
            disabled={exporting}
            className={`${ui.btnSecondary} w-full`}
          >
            {exporting ? "Preparing…" : "⬇ Export sales CSV"}
          </button>
        </>
      )}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <ReportsInner />
    </Suspense>
  );
}
