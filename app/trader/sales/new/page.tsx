"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBizId } from "@/lib/useBizId";
import { createClient } from "@/lib/supabase/client";
import { formatNaira, koboToNaira } from "@/lib/money";
import { ui, PageHeader, BizMissing } from "../../_ui";

interface Item {
  id: string;
  name: string;
  sku: string;
  unit: string;
  selling_price_kobo: number;
  on_hand: number;
}

interface Line {
  item: Item;
  qty: number;
  price: number; // naira per unit
}

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

const METHODS = [
  { key: "cash", label: "Cash", emoji: "💵" },
  { key: "bank_transfer", label: "Transfer", emoji: "🏦" },
  { key: "card", label: "Card", emoji: "💳" },
  { key: "mobile_money", label: "Mobile", emoji: "📱" },
  { key: "credit", label: "Credit", emoji: "🤝" },
] as const;

function fmtQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function PosInner() {
  const biz = useBizId();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [discount, setDiscount] = useState("");
  const [method, setMethod] = useState<(typeof METHODS)[number]["key"]>("cash");
  const [paid, setPaid] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cusSearch, setCusSearch] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idemRef = useRef<string | null>(null);

  useEffect(() => {
    if (!biz) return;
    (async () => {
      const res = await fetch(`/api/trader/items?biz=${biz}`);
      const json = await res.json();
      if (res.ok) {
        setItems(
          (json.items ?? []).filter((i: Item & { is_active: boolean }) => i.is_active)
        );
      }
      // Customer lookup via RLS-permitted read.
      const supabase = createClient();
      const { data } = await supabase
        .from("as_customers")
        .select("id, name, phone")
        .eq("business_id", biz)
        .order("name");
      if (data) setCustomers(data as Customer[]);
    })();
  }, [biz]);

  if (!biz) return <BizMissing />;

  const filteredItems = search
    ? items.filter(
        (i) =>
          i.name.toLowerCase().includes(search.toLowerCase()) ||
          i.sku.toLowerCase().includes(search.toLowerCase())
      )
    : items.slice(0, 8);

  const filteredCustomers = cusSearch
    ? customers.filter((c) => c.name.toLowerCase().includes(cusSearch.toLowerCase()))
    : customers.slice(0, 6);

  const gross = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const discountN = Number(discount) || 0;
  const net = Math.max(0, gross - discountN);

  const addLine = (item: Item) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.item.id === item.id);
      if (existing) {
        return prev.map((l) =>
          l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [...prev, { item, qty: 1, price: koboToNaira(item.selling_price_kobo) }];
    });
  };

  const checkout = async () => {
    if (!lines.length || pending) return;
    setPending(true);
    setError(null);
    idemRef.current = crypto.randomUUID(); // fresh key per attempt
    try {
      for (const l of lines) {
        if (l.qty > l.item.on_hand) {
          throw new Error(`Not enough stock for ${l.item.name} (have ${fmtQty(l.item.on_hand)} ${l.item.unit})`);
        }
      }
      const res = await fetch(`/api/trader/sales?biz=${biz}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({
            item_id: l.item.id,
            qty: l.qty,
            unit_price: l.price,
          })),
          discount: discountN,
          customer_id: customerId || null,
          customer_name: customerId ? null : customerName.trim() || null,
          customer_phone: customerId ? null : customerPhone.trim() || null,
          payment_method: method,
          amount_paid: method === "credit" ? 0 : Number(paid) || 0,
          idempotency_token: idemRef.current,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Sale failed");
      router.push(`/trader/sales/${json.id}?biz=${biz}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sale failed");
      setPending(false);
    }
  };

  return (
    <div className={ui.page}>
      <PageHeader eyebrow="Trader" title="Record Sale" subtitle="Point of sale." />
      <Link href={`/trader?biz=${biz}`} className={`${ui.btnIcon} mb-4`}>
        ← Dashboard
      </Link>

      {error && <div className={`${ui.error} mb-4`}>{error}</div>}

      <div className={ui.card}>
        <label className={ui.label}>Add items</label>
        <input
          className={ui.input}
          placeholder="Search items…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="mt-2 max-h-56 space-y-1 overflow-y-auto">
          {filteredItems.map((i) => (
            <button
              key={i.id}
              type="button"
              onClick={() => addLine(i)}
              disabled={pending || i.on_hand <= 0}
              className="flex w-full items-center justify-between rounded-2xl border border-neutral-100 px-4 py-3 text-left transition hover:border-green-300 hover:bg-green-50/50 active:scale-[0.99] disabled:opacity-40"
            >
              <div className="min-w-0">
                <p className="truncate font-bold text-neutral-900">{i.name}</p>
                <p className={ui.muted}>
                  {formatNaira(i.selling_price_kobo)} / {i.unit} · {fmtQty(i.on_hand)} in stock
                </p>
              </div>
              <span className="shrink-0 text-xl font-black text-green-700">＋</span>
            </button>
          ))}
          {filteredItems.length === 0 && (
            <p className={`${ui.muted} py-4 text-center`}>No items found.</p>
          )}
        </div>
      </div>

      <div className={`${ui.card} mt-4`}>
        <h2 className={ui.sectionTitle}>🧾 Current sale</h2>
        {lines.length === 0 ? (
          <p className={`${ui.muted} mt-2`}>Tap an item above to add it.</p>
        ) : (
          <div className="mt-2 space-y-2">
            {lines.map((l) => (
              <div
                key={l.item.id}
                className="rounded-2xl border border-neutral-100 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-neutral-900">{l.item.name}</p>
                  <button
                    type="button"
                    onClick={() =>
                      setLines((prev) => prev.filter((x) => x.item.id !== l.item.id))
                    }
                    disabled={pending}
                    className="text-sm font-bold text-red-600"
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div>
                    <label className={ui.label}>Qty ({l.item.unit})</label>
                    <input
                      className={ui.input}
                      type="number"
                      min="0"
                      step="any"
                      value={l.qty}
                      disabled={pending}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((x) =>
                            x.item.id === l.item.id
                              ? { ...x, qty: Number(e.target.value) }
                              : x
                          )
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className={ui.label}>Price (₦)</label>
                    <input
                      className={ui.input}
                      type="number"
                      min="0"
                      step="0.01"
                      value={l.price}
                      disabled={pending}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((x) =>
                            x.item.id === l.item.id
                              ? { ...x, price: Number(e.target.value) }
                              : x
                          )
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className={ui.label}>Line total</label>
                    <p className="px-1 py-3 font-extrabold text-neutral-900">
                      {formatNaira(Math.round(l.qty * l.price * 100))}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`${ui.card} mt-4 space-y-4`}>
        <div>
          <label className={ui.label}>Discount (₦)</label>
          <input
            className={ui.input}
            type="number"
            min="0"
            step="0.01"
            value={discount}
            disabled={pending}
            onChange={(e) => setDiscount(e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div>
          <label className={ui.label}>Customer (optional)</label>
          <input
            className={`${ui.input} mb-2`}
            placeholder="Search existing customers…"
            value={cusSearch}
            disabled={pending}
            onChange={(e) => setCusSearch(e.target.value)}
          />
          <div className="mb-2 flex flex-wrap gap-2">
            {filteredCustomers.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={pending}
                onClick={() => {
                  setCustomerId(customerId === c.id ? "" : c.id);
                  setCustomerName("");
                  setCustomerPhone("");
                }}
                className={`${ui.chip} ${customerId === c.id ? ui.chipActive : ""}`}
              >
                {c.name}
              </button>
            ))}
          </div>
          {!customerId && (
            <div className="grid grid-cols-2 gap-2">
              <input
                className={ui.input}
                placeholder="New customer name"
                value={customerName}
                disabled={pending}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <input
                className={ui.input}
                placeholder="Phone (optional)"
                value={customerPhone}
                disabled={pending}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          )}
        </div>

        <div>
          <label className={ui.label}>Payment method</label>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {METHODS.map((m) => (
              <button
                key={m.key}
                type="button"
                disabled={pending}
                onClick={() => setMethod(m.key)}
                className={`${ui.chip} ${method === m.key ? ui.chipActive : ""}`}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>

        {method !== "credit" && (
          <div>
            <label className={ui.label}>Amount paid (₦)</label>
            <input
              className={ui.input}
              type="number"
              min="0"
              step="0.01"
              value={paid}
              disabled={pending}
              onChange={(e) => setPaid(e.target.value)}
              placeholder="0.00"
            />
          </div>
        )}

        <div className="space-y-1 border-t border-neutral-100 pt-3">
          <div className="flex justify-between text-sm">
            <span className="text-neutral-500">Gross</span>
            <span className="font-bold">{formatNaira(Math.round(gross * 100))}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-neutral-500">Discount</span>
            <span className="font-bold">{formatNaira(Math.round(discountN * 100))}</span>
          </div>
          <div className="flex justify-between text-lg">
            <span className="font-extrabold text-neutral-900">Total</span>
            <span className="font-black text-green-700">{formatNaira(Math.round(net * 100))}</span>
          </div>
        </div>

        <button
          onClick={checkout}
          disabled={pending || lines.length === 0}
          className={`${ui.btnPrimary} w-full`}
        >
          {pending ? "Processing…" : `✅ Complete sale · ${formatNaira(Math.round(net * 100))}`}
        </button>
        <p className={`${ui.muted} text-center`}>
          Safe to tap once — double taps won&apos;t create duplicate sales.
        </p>
      </div>
    </div>
  );
}

export default function RecordSalePage() {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <PosInner />
    </Suspense>
  );
}
