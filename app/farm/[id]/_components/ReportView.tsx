"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Card,
  FieldLabel,
  inputClass,
  EmptyState,
} from "@/lib/as-ui";
import { formatNaira, formatNairaShort } from "@/lib/money";
import { api } from "../../_components/api";

interface ReportData {
  year: number;
  farm: { id: string; name: string };
  expenses: {
    total_kobo: number;
    count: number;
    by_category: { category: string; total_kobo: number; count: number }[];
  };
  activities: { total_cost_kobo: number; count: number };
  harvests: {
    total_revenue_kobo: number;
    count: number;
    by_crop: {
      crop: string;
      unit: string;
      quantity: number;
      revenue_kobo: number;
      count: number;
    }[];
  };
  totals: {
    revenue_kobo: number;
    expenses_kobo: number;
    activity_costs_kobo: number;
    costs_kobo: number;
    net_kobo: number;
  };
}

export default function ReportView({
  farmId,
  farmName,
}: {
  farmId: string;
  farmName: string;
}) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (y: number) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api<ReportData>(
          `/api/farms/${farmId}/report?year=${y}`,
          "GET"
        );
        setReport(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load report");
      } finally {
        setLoading(false);
      }
    },
    [farmId]
  );

  useEffect(() => {
    load(year);
  }, [load, year]);

  const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];
  const net = report?.totals.net_kobo ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Season report
        </h2>
        <div className="w-32">
          <FieldLabel htmlFor="report-year">Year</FieldLabel>
          <select
            id="report-year"
            className={inputClass}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
      ) : error ? (
        <EmptyState emoji="⚠️" title="Could not load report" body={error} />
      ) : report ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[1.75rem] bg-white p-4 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)]">
              <p className="text-2xl">🌾</p>
              <p className="mt-1 text-xl font-extrabold tracking-tight text-[#0b7a43] sm:text-2xl">
                {formatNairaShort(report.totals.revenue_kobo)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-500">Harvest revenue</p>
            </div>
            <div className="rounded-[1.75rem] bg-white p-4 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)]">
              <p className="text-2xl">💰</p>
              <p className="mt-1 text-xl font-extrabold tracking-tight text-neutral-900 sm:text-2xl">
                {formatNairaShort(report.totals.expenses_kobo)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-500">Expenses</p>
            </div>
            <div className="rounded-[1.75rem] bg-white p-4 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)]">
              <p className="text-2xl">🧑‍🌾</p>
              <p className="mt-1 text-xl font-extrabold tracking-tight text-neutral-900 sm:text-2xl">
                {formatNairaShort(report.totals.activity_costs_kobo)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-500">Activity costs</p>
            </div>
            <div
              className={`rounded-[1.75rem] p-4 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)] ${
                net >= 0 ? "bg-white" : "bg-red-50"
              }`}
            >
              <p className="text-2xl">{net >= 0 ? "📈" : "📉"}</p>
              <p
                className={`mt-1 text-xl font-extrabold tracking-tight sm:text-2xl ${
                  net >= 0 ? "text-[#0b7a43]" : "text-red-700"
                }`}
              >
                {formatNairaShort(net)}
              </p>
              <p className="mt-1 text-xs font-medium text-neutral-500">
                Net (revenue − costs)
              </p>
            </div>
          </div>

          <Card>
            <h3 className="text-sm font-extrabold uppercase tracking-widest text-neutral-400">
              Expenses by category
            </h3>
            {report.expenses.by_category.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-500">
                No expenses recorded in {report.year}.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {report.expenses.by_category.map((c) => (
                  <div key={c.category}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-neutral-800">
                        {c.category}
                        <span className="ml-2 font-medium text-neutral-400">
                          ×{c.count}
                        </span>
                      </span>
                      <span className="font-extrabold text-neutral-900">
                        {formatNaira(c.total_kobo)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700"
                        style={{
                          width: `${
                            report.expenses.total_kobo > 0
                              ? (c.total_kobo / report.expenses.total_kobo) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h3 className="text-sm font-extrabold uppercase tracking-widest text-neutral-400">
              Harvests
            </h3>
            {report.harvests.by_crop.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-500">
                No harvests logged in {report.year}.
              </p>
            ) : (
              <div className="!-mx-0 mt-1 divide-y divide-neutral-100">
                {report.harvests.by_crop.map((h) => (
                  <div key={`${h.crop}-${h.unit}`} className="flex items-center gap-3 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                      🌾
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold text-neutral-900">
                        {h.crop}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {h.quantity.toLocaleString()} {h.unit} · {h.count} harvest
                        {h.count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-extrabold text-[#0b7a43]">
                      {formatNaira(h.revenue_kobo)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between py-3">
                  <span className="text-sm font-bold text-neutral-500">
                    Total harvest revenue
                  </span>
                  <span className="text-lg font-extrabold text-neutral-900">
                    {formatNaira(report.harvests.total_revenue_kobo)}
                  </span>
                </div>
              </div>
            )}
          </Card>

          <Card>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="font-medium text-neutral-500">Harvest revenue</span>
                <span className="font-extrabold text-[#0b7a43]">
                  {formatNaira(report.totals.revenue_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium text-neutral-500">
                  Expenses ({report.expenses.count})
                </span>
                <span className="font-bold text-neutral-800">
                  −{formatNaira(report.totals.expenses_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium text-neutral-500">
                  Activity costs ({report.activities.count})
                </span>
                <span className="font-bold text-neutral-800">
                  −{formatNaira(report.totals.activity_costs_kobo)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-100 pt-2 text-base">
                <span className="font-extrabold text-neutral-900">Net profit</span>
                <span
                  className={`font-extrabold ${net >= 0 ? "text-[#0b7a43]" : "text-red-700"}`}
                >
                  {formatNaira(net)}
                </span>
              </div>
            </div>
            <p className="mt-3 text-xs text-neutral-400">
              {farmName} · {report.year} season
            </p>
          </Card>
        </>
      ) : null}
    </div>
  );
}
