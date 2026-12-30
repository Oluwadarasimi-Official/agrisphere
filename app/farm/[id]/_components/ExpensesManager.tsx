"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
} from "@/lib/as-ui";
import { formatNaira } from "@/lib/money";
import { api, todayISO } from "../../_components/api";
import type { FarmExpense } from "../../_types";
import { formatDate } from "../../_types";

const CATEGORIES = [
  "Seeds",
  "Fertilizer",
  "Pesticides",
  "Labour",
  "Irrigation",
  "Equipment",
  "Transport",
  "Land",
  "Other",
];

export default function ExpensesManager({
  farmId,
  expenses,
}: {
  farmId: string;
  expenses: FarmExpense[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState("Seeds");
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) {
      map.set(e.category, (map.get(e.category) ?? 0) + (Number(e.amount_kobo) || 0));
    }
    const rows: [string, number][] = [];
    map.forEach((v, k) => rows.push([k, v]));
    return rows.sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const total = categoryTotals.reduce((s, [, k]) => s + k, 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const finalCategory =
      category === "Other" && customCategory.trim() ? customCategory.trim() : category;
    if (!amount.trim() || Number(amount) <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/farms/${farmId}/expenses`, "POST", {
        category: finalCategory,
        amount_naira: amount.trim(),
        expense_date: date || undefined,
        note: note.trim() || undefined,
      });
      setAmount("");
      setNote("");
      setCustomCategory("");
      setDate(todayISO());
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record expense");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this expense?")) return;
    setDeletingId(id);
    try {
      await api(`/api/farms/${farmId}/expenses?id=${id}`, "DELETE");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete expense");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Expenses
        </h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showForm ? "Close" : "＋ Add expense"}
        </button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Category *</FieldLabel>
                <select
                  className={inputClass}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel>Amount (₦) *</FieldLabel>
                <input
                  className={inputClass}
                  placeholder="e.g. 15000"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>
            {category === "Other" && (
              <div>
                <FieldLabel>Custom category</FieldLabel>
                <input
                  className={inputClass}
                  placeholder="e.g. Soil testing"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  maxLength={120}
                />
              </div>
            )}
            <div>
              <FieldLabel>Date</FieldLabel>
              <input
                type="date"
                className={inputClass}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Note</FieldLabel>
              <input
                className={inputClass}
                placeholder="e.g. 3 bags of NPK from Mama Nkechi"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
              />
            </div>
            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <PrimaryButton type="submit" disabled={saving} className="flex-1">
                {saving ? "Saving…" : "Record expense"}
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      {expenses.length === 0 && !showForm ? (
        <EmptyState
          emoji="💰"
          title="No expenses recorded yet"
          body="Track every naira you spend — seeds, labour, transport — to know your true profit."
        />
      ) : (
        <>
          {categoryTotals.length > 0 && (
            <Card>
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-neutral-400">
                By category
              </h3>
              <div className="mt-3 space-y-2.5">
                {categoryTotals.map(([cat, kobo]) => (
                  <div key={cat}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-neutral-800">{cat}</span>
                      <span className="font-extrabold text-[#0b7a43]">
                        {formatNaira(kobo)}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700"
                        style={{ width: `${total > 0 ? (kobo / total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                <span className="text-sm font-bold text-neutral-500">Total</span>
                <span className="text-xl font-extrabold text-neutral-900">
                  {formatNaira(total)}
                </span>
              </div>
            </Card>
          )}

          <Card className="!p-0 overflow-hidden">
            {expenses.map((e, i) => (
              <div
                key={e.id}
                className={`flex items-center gap-3 px-5 py-3.5 ${
                  i > 0 ? "border-t border-neutral-100" : ""
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                  💰
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold text-neutral-900">{e.category}</p>
                  <p className="truncate text-xs text-neutral-500">
                    {formatDate(e.expense_date)}
                    {e.note ? ` · ${e.note}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-extrabold text-neutral-900">
                  {formatNaira(e.amount_kobo)}
                </span>
                <button
                  onClick={() => remove(e.id)}
                  disabled={deletingId === e.id}
                  aria-label="Delete expense"
                  className="shrink-0 rounded-full px-2 py-1 text-lg text-neutral-300 transition hover:text-red-600"
                >
                  ×
                </button>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
