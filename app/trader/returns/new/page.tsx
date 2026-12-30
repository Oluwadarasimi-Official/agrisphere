"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, BizMissing } from "../../_ui";

interface SaleOption {
  id: string;
  sale_number: string;
  customer_name: string | null;
  net_kobo: number;
  created_at: string;
}

interface SaleItem {
  id: string;
  itemId: string;
  name: string;
  unit: string;
  qty: number;
  unitPriceKobo: number;
  unitCostKobo: number;
  alreadyReturned: number;
}

const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "mobile_money", label: "Mobile money" },
];

function NewReturnInner() {
  const biz = useBizId();
  const router = useRouter();
  const [sales, setSales] = useState<SaleOption[]>([]);
  const [saleId, setSaleId] = useState("");
  const [items, setItems] = useState<SaleItem[]>([]);
  const [loadingSales, setLoadingSales] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [qtys, setQtys] = useState<Record<string, string>>({});
  const [restock, setRestock] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState("");
  const [restockDefault, setRestockDefault] = useState(true);
  const [refundPaidOut, setRefundPaidOut] = useState(false);
  const [method, setMethod] = useState("cash");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!biz) return;
    (async () => {
      setLoadingSales(true);
      try {
        const res = await fetch(
          `/api/trader/returns?biz=${encodeURIComponent(biz)}&mode=sales`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load sales");
        setSales(data.sales ?? []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setLoadingSales(false);
      }
    })();
  }, [biz]);

  useEffect(() => {
    if (!biz || !saleId) {
      setItems([]);
      return;
    }
    (async () => {
      setLoadingDetail(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/trader/returns?biz=${encodeURIComponent(biz)}&mode=saleDetail&saleId=${encodeURIComponent(saleId)}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load sale");
        const list: SaleItem[] = data.items ?? [];
        setItems(list);
        setQtys({});
        const rs: Record<string, boolean> = {};
        for (const i of list) rs[i.id] = restockDefault;
        setRestock(rs);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
      } finally {
        setLoadingDetail(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biz, saleId]);

  const returnable = useMemo(
    () => items.filter((i) => i.qty - i.alreadyReturned > 1e-9),
    [items]
  );

  const computed = useMemo(() => {
    let refund = 0;
    let count = 0;
    for (const i of returnable) {
      const q = parseFloat(qtys[i.id] ?? "");
      if (Number.isFinite(q) && q > 0) {
        refund += Math.round(q * i.unitPriceKobo);
        count += 1;
      }
    }
    return { refund, count };
  }, [qtys, returnable]);

  const submit = async () => {
    if (!biz || !saleId) return;
    setError(null);
    try {
      const lines = returnable
        .map((i) => {
          const q = parseFloat(qtys[i.id] ?? "");
          const max = i.qty - i.alreadyReturned;
          if (!Number.isFinite(q) || q <= 0) return null;
          if (q - max > 1e-9)
            throw new Error(`${i.name}: only ${max} ${i.unit} can still be returned`);
          return {
            saleItemId: i.id,
            qty: q,
            restock: restock[i.id] ?? restockDefault,
          };
        })
        .filter(Boolean);
      if (lines.length === 0) throw new Error("Enter a return quantity for at least one item");

      setSubmitting(true);
      const res = await fetch(
        `/api/trader/returns?biz=${encodeURIComponent(biz)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            saleId,
            reason: reason.trim() || null,
            restockDefault,
            refundPaidOut,
            method,
            items: lines,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save return");
      router.push(`/trader/returns?biz=${encodeURIComponent(biz)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setSubmitting(false);
    }
  };

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <PageHeader
          eyebrow="After sales"
          title="New return"
          subtitle="Pick a sale, then the items coming back."
        />
        <button onClick={() => router.back()} className={ui.btnIcon}>
          ← Back
        </button>
      </div>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      {/* Sale picker */}
      <section className={`${ui.card} mb-4`}>
        <h2 className={`${ui.sectionTitle} mb-3`}>1 · Choose sale</h2>
        <label className={ui.label}>Sale</label>
        <select
          className={ui.input}
          value={saleId}
          onChange={(e) => setSaleId(e.target.value)}
          disabled={loadingSales}
        >
          <option value="">— Select a sale —</option>
          {sales.map((s) => (
            <option key={s.id} value={s.id}>
              {s.sale_number} · {s.customer_name ?? "Customer"} ·{" "}
              {formatNaira(s.net_kobo)}
            </option>
          ))}
        </select>
      </section>

      {loadingDetail && <div className={`${ui.card} h-32 animate-pulse`} />}

      {!loadingDetail && saleId && returnable.length === 0 && (
        <div className={`${ui.card} mb-4`}>
          <p className={ui.muted}>
            Everything from this sale has already been returned.
          </p>
        </div>
      )}

      {returnable.length > 0 && (
        <>
          {/* Items */}
          <section className={`${ui.card} mb-4`}>
            <h2 className={`${ui.sectionTitle} mb-1`}>2 · Items to return</h2>
            <p className={`${ui.muted} mb-3`}>
              Refund is calculated from each item&apos;s sale price.
            </p>
            <div className="space-y-3">
              {returnable.map((i) => {
                const max = i.qty - i.alreadyReturned;
                const q = parseFloat(qtys[i.id] ?? "");
                const lineRefund =
                  Number.isFinite(q) && q > 0 ? Math.round(q * i.unitPriceKobo) : 0;
                return (
                  <div
                    key={i.id}
                    className="rounded-3xl border border-neutral-100 bg-neutral-50/60 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-extrabold text-neutral-900">
                          {i.name}
                        </p>
                        <p className={ui.muted}>
                          Sold {i.qty} {i.unit}
                          {i.alreadyReturned > 0 &&
                            ` · ${i.alreadyReturned} already returned`}
                          {" · "}
                          {formatNaira(i.unitPriceKobo)}/{i.unit}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <div>
                        <label className={ui.label}>
                          Qty back (max {max})
                        </label>
                        <input
                          className={ui.input}
                          inputMode="decimal"
                          placeholder="0"
                          value={qtys[i.id] ?? ""}
                          onChange={(e) =>
                            setQtys((q2) => ({ ...q2, [i.id]: e.target.value }))
                          }
                        />
                      </div>
                      <div className="flex items-end justify-between pb-1">
                        <p className="text-sm font-black text-neutral-900">
                          {lineRefund > 0 ? formatNaira(lineRefund) : "—"}
                        </p>
                        <label className="flex items-center gap-1.5 text-sm font-bold text-neutral-700">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-green-700"
                            checked={restock[i.id] ?? restockDefault}
                            onChange={(e) =>
                              setRestock((r) => ({ ...r, [i.id]: e.target.checked }))
                            }
                          />
                          Restock
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
              <p className="font-bold text-neutral-600">Total refund</p>
              <p className="text-2xl font-black text-red-600">
                {formatNaira(computed.refund)}
              </p>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm font-bold text-neutral-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-green-700"
                checked={restockDefault}
                onChange={(e) => setRestockDefault(e.target.checked)}
              />
              Restock returned items by default
            </label>
          </section>

          {/* Refund handling */}
          <section className={`${ui.card} mb-6`}>
            <h2 className={`${ui.sectionTitle} mb-3`}>3 · Refund</h2>
            <div>
              <label className={ui.label}>Reason (optional)</label>
              <input
                className={ui.input}
                placeholder="e.g. Damaged on delivery"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm font-bold text-neutral-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-green-700"
                checked={refundPaidOut}
                onChange={(e) => setRefundPaidOut(e.target.checked)}
              />
              Refund paid out to customer now
            </label>
            {refundPaidOut && (
              <div className="mt-3">
                <label className={ui.label}>Refund method</label>
                <select
                  className={ui.input}
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  {METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>

          <button
            onClick={submit}
            disabled={submitting || computed.count === 0}
            className={`${ui.btnPrimary} w-full`}
          >
            {submitting ? "Saving…" : "Record return"}
          </button>
        </>
      )}
    </div>
  );
}

export default function NewReturnPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} h-40 animate-pulse`} />
        </div>
      }
    >
      <NewReturnInner />
    </Suspense>
  );
}
