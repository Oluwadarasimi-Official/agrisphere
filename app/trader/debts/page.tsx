"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira, nairaToKobo } from "@/lib/money";
import { ui, PageHeader, StatusPill, EmptyState, BizMissing } from "../_ui";

interface Debt {
  id: string;
  kind: "debt" | "orphan_sale";
  partyType: "customer" | "supplier";
  partyName: string;
  customerId: string | null;
  supplierId: string | null;
  saleId: string | null;
  purchaseId: string | null;
  saleNumber: string | null;
  amountKobo: number;
  balanceKobo: number;
  status: string;
  dueDate: string | null;
  createdAt: string;
}

const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "mobile_money", label: "Mobile money" },
];

function DebtsInner() {
  const biz = useBizId();
  const router = useRouter();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [orphans, setOrphans] = useState<Debt[]>([]);
  const [totals, setTotals] = useState({ customerOwedKobo: 0, supplierOwedKobo: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // payment modal
  const [payTarget, setPayTarget] = useState<Debt | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("cash");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!biz) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/trader/debts?biz=${encodeURIComponent(biz)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load debts");
      setDebts(data.debts ?? []);
      setOrphans(data.orphanSales ?? []);
      setTotals(data.totals ?? { customerOwedKobo: 0, supplierOwedKobo: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [biz]);

  useEffect(() => {
    load();
  }, [load]);

  const owedToYou = useMemo(
    () => [
      ...debts.filter(
        (d) => d.partyType === "customer" && d.status !== "settled"
      ),
      ...orphans,
    ],
    [debts, orphans]
  );
  const youOwe = useMemo(
    () =>
      debts.filter(
        (d) => d.partyType === "supplier" && d.status !== "settled"
      ),
    [debts]
  );
  const settled = useMemo(
    () => debts.filter((d) => d.status === "settled"),
    [debts]
  );

  const openPay = (d: Debt) => {
    setPayTarget(d);
    setPayAmount((Number(d.balanceKobo) / 100).toFixed(2));
    setPayMethod("cash");
    setPayError(null);
  };

  const submitPayment = async () => {
    if (!biz || !payTarget) return;
    setPayError(null);
    try {
      const amountKobo = nairaToKobo(payAmount || "0");
      if (amountKobo <= 0) throw new Error("Enter an amount greater than zero");
      if (amountKobo > Number(payTarget.balanceKobo))
        throw new Error("Amount is more than the outstanding balance");
      setPaying(true);
      const body: Record<string, unknown> = {
        amountKobo,
        method: payMethod,
        direction: payTarget.partyType === "customer" ? "in" : "out",
      };
      if (payTarget.kind === "debt") body.debtId = payTarget.id;
      else if (payTarget.saleId) body.saleId = payTarget.saleId;
      else if (payTarget.purchaseId) body.purchaseId = payTarget.purchaseId;

      const res = await fetch(
        `/api/trader/payments?biz=${encodeURIComponent(biz)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not record payment");
      setPayTarget(null);
      await load();
    } catch (e) {
      setPayError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setPaying(false);
    }
  };

  if (!biz) return <BizMissing />;

  const debtCard = (d: Debt) => (
    <div key={d.id} className={ui.card}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[17px] font-extrabold text-neutral-900">
            {d.partyName}
          </p>
          <p className={`${ui.muted} mt-0.5`}>
            {d.saleNumber ? `${d.saleNumber} · ` : ""}
            {d.kind === "orphan_sale"
              ? "Credit sale — no debt record yet"
              : `Total ${formatNaira(d.amountKobo)}`}
            {d.dueDate
              ? ` · due ${new Date(d.dueDate + "T00:00:00").toLocaleDateString("en-NG", { day: "numeric", month: "short" })}`
              : ""}
          </p>
        </div>
        <StatusPill status={d.status} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="text-lg font-black text-neutral-900">
            {formatNaira(d.balanceKobo)}
          </p>
          <p className={ui.muted}>outstanding</p>
        </div>
        {d.status !== "settled" && (
          <button onClick={() => openPay(d)} className={ui.btnPrimary + " !px-5 !py-2.5 !text-sm"}>
            Record payment
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="Owed money"
          title="Debts"
          subtitle="Who owes you, and who you owe."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className={ui.stat}>
          <p className={ui.statNumber}>{formatNaira(totals.customerOwedKobo)}</p>
          <p className={ui.statLabel}>Customers owe you</p>
        </div>
        <div className={ui.stat}>
          <p className={`${ui.statNumber} !text-amber-600`}>
            {formatNaira(totals.supplierOwedKobo)}
          </p>
          <p className={ui.statLabel}>You owe suppliers</p>
        </div>
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${ui.card} h-32 animate-pulse`} />
          ))}
        </div>
      ) : (
        <>
          <h2 className={`${ui.sectionTitle} mb-3`}>Owed to you</h2>
          {owedToYou.length === 0 ? (
            <div className="mb-6">
              <EmptyState emoji="🎉" title="Nobody owes you" />
            </div>
          ) : (
            <div className="mb-6 space-y-3">{owedToYou.map(debtCard)}</div>
          )}

          <h2 className={`${ui.sectionTitle} mb-3`}>You owe</h2>
          {youOwe.length === 0 ? (
            <div className="mb-6">
              <EmptyState emoji="✅" title="Nothing owed to suppliers" />
            </div>
          ) : (
            <div className="mb-6 space-y-3">{youOwe.map(debtCard)}</div>
          )}

          {settled.length > 0 && (
            <>
              <h2 className={`${ui.sectionTitle} mb-3`}>Settled</h2>
              <div className="space-y-3 opacity-70">
                {settled.map(debtCard)}
              </div>
            </>
          )}
        </>
      )}

      {/* Payment modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className={`${ui.card} w-full max-w-md !p-6`}>
            <h3 className={`${ui.sectionTitle} mb-1`}>
              {payTarget.partyType === "customer" ? "Receive" : "Pay"} —{" "}
              {payTarget.partyName}
            </h3>
            <p className={`${ui.muted} mb-4`}>
              Outstanding:{" "}
              <span className="font-extrabold text-neutral-900">
                {formatNaira(payTarget.balanceKobo)}
              </span>
            </p>
            {payError && <div className={`${ui.error} mb-3`}>{payError}</div>}
            <div className="grid gap-3">
              <div>
                <label className={ui.label}>Amount (₦)</label>
                <input
                  className={ui.input}
                  inputMode="decimal"
                  placeholder="0.00"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                />
              </div>
              <div>
                <label className={ui.label}>Method</label>
                <select
                  className={ui.input}
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                >
                  {METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={submitPayment}
                  disabled={paying}
                  className={`${ui.btnPrimary} flex-1`}
                >
                  {paying ? "Saving…" : "Confirm payment"}
                </button>
                <button
                  onClick={() => setPayTarget(null)}
                  className={ui.btnSecondary}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DebtsPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <DebtsInner />
    </Suspense>
  );
}
