"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { ui, PageHeader, EmptyState, BizMissing } from "../_ui";

interface Expense {
  id: string;
  category: string;
  description: string | null;
  amount_kobo: number;
  expense_date: string;
  created_at: string;
}

const CATEGORIES = [
  "all",
  "transport",
  "labour",
  "rent",
  "utilities",
  "packaging",
  "other",
] as const;

function ExpensesInner() {
  const biz = useBizId();
  const router = useRouter();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // form state
  const [fCategory, setFCategory] = useState("transport");
  const [fDesc, setFDesc] = useState("");
  const [fAmount, setFAmount] = useState("");
  const [fDate, setFDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!biz) return;
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ biz });
      if (category !== "all") qs.set("category", category);
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await fetch(`/api/trader/expenses?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load expenses");
      setExpenses(data.expenses ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [biz, category, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const total = useMemo(
    () => expenses.reduce((s, e) => s + Number(e.amount_kobo), 0),
    [expenses]
  );

  const save = async () => {
    if (!biz) return;
    setError(null);
    try {
      const amountKobo = nairaToKobo(fAmount || "0");
      if (amountKobo <= 0) throw new Error("Enter an amount greater than zero");
      setSaving(true);
      const res = await fetch(
        `/api/trader/expenses?biz=${encodeURIComponent(biz)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: fCategory,
            description: fDesc.trim() || null,
            amountKobo,
            expenseDate: fDate || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save expense");
      setFDesc("");
      setFAmount("");
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!biz) return;
    if (!window.confirm("Delete this expense? This is recorded in the audit log.")) return;
    setDeleting(id);
    try {
      const res = await fetch(
        `/api/trader/expenses?biz=${encodeURIComponent(biz)}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not delete expense");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setDeleting(null);
    }
  };

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="Money out"
          title="Expenses"
          subtitle="Track every naira spent running the business."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      <div className={`${ui.stat} mb-5`}>
        <p className={ui.statNumber}>{formatNaira(total)}</p>
        <p className={ui.statLabel}>
          Total expenses{category !== "all" ? ` · ${category}` : ""}
        </p>
      </div>

      <div className="mb-3 flex gap-2 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`${ui.chip} ${category === c ? ui.chipActive : ""} capitalize`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2">
        <div>
          <label className={ui.label}>From</label>
          <input
            type="date"
            className={ui.input}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label className={ui.label}>To</label>
          <input
            type="date"
            className={ui.input}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {showForm ? (
        <section className={`${ui.card} mb-4`}>
          <h2 className={`${ui.sectionTitle} mb-3`}>Add expense</h2>
          <div className="grid gap-3">
            <div>
              <label className={ui.label}>Category</label>
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {CATEGORIES.filter((c) => c !== "all").map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFCategory(c)}
                    className={`${ui.chip} ${fCategory === c ? ui.chipActive : ""} capitalize`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={ui.label}>Amount (₦)</label>
                <input
                  className={ui.input}
                  inputMode="decimal"
                  placeholder="0.00"
                  value={fAmount}
                  onChange={(e) => setFAmount(e.target.value)}
                />
              </div>
              <div>
                <label className={ui.label}>Date</label>
                <input
                  type="date"
                  className={ui.input}
                  value={fDate}
                  onChange={(e) => setFDate(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className={ui.label}>Description (optional)</label>
              <input
                className={ui.input}
                placeholder="e.g. Fuel for delivery van"
                value={fDesc}
                onChange={(e) => setFDesc(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={save}
                disabled={saving}
                className={`${ui.btnPrimary} flex-1`}
              >
                {saving ? "Saving…" : "Save expense"}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className={ui.btnSecondary}
              >
                Cancel
              </button>
            </div>
          </div>
        </section>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className={`${ui.btnPrimary} mb-4 w-full`}
        >
          ＋ Add expense
        </button>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${ui.card} h-24 animate-pulse`} />
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <EmptyState
          emoji="💸"
          title="No expenses found"
          body="Add your first expense to start tracking."
        />
      ) : (
        <div className="space-y-3">
          {expenses.map((e) => (
            <div key={e.id} className={ui.card}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-green-600">
                    {e.category}
                  </p>
                  <p className="mt-0.5 truncate text-[16px] font-extrabold text-neutral-900">
                    {e.description || "—"}
                  </p>
                  <p className={`${ui.muted} mt-0.5`}>
                    {new Date(e.expense_date + "T00:00:00").toLocaleDateString(
                      "en-NG",
                      { day: "numeric", month: "short", year: "numeric" }
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-neutral-900">
                    {formatNaira(e.amount_kobo)}
                  </p>
                  <button
                    onClick={() => remove(e.id)}
                    disabled={deleting === e.id}
                    className="mt-1 text-sm font-bold text-red-600 disabled:opacity-50"
                  >
                    {deleting === e.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExpensesPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <ExpensesInner />
    </Suspense>
  );
}
