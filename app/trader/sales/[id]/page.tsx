"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useBizId } from "@/lib/useBizId";
import { createClient } from "@/lib/supabase/client";
import { formatNaira } from "@/lib/money";
import { ui, BizMissing, StatusPill } from "../../_ui";

interface SaleLine {
  id: string;
  qty: number;
  unit_price_kobo: number;
  line_total_kobo: number;
  as_inventory_items: { name: string; unit: string } | null;
}

interface Sale {
  id: string;
  sale_number: string;
  customer_name: string | null;
  gross_kobo: number;
  discount_kobo: number;
  net_kobo: number;
  amount_paid_kobo: number;
  payment_status: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  created_by: string | null;
}

interface Business {
  name: string;
  location: string | null;
}

function fmtQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function ReceiptInner({ id }: { id: string }) {
  const biz = useBizId();
  const [sale, setSale] = useState<Sale | null>(null);
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!biz) return;
    (async () => {
      try {
        const supabase = createClient();
        const { data: s, error: sErr } = await supabase
          .from("as_sales")
          .select(
            "id, sale_number, customer_name, gross_kobo, discount_kobo, net_kobo, amount_paid_kobo, payment_status, payment_method, notes, created_at, created_by, business_id"
          )
          .eq("id", id)
          .eq("business_id", biz)
          .single();
        if (sErr || !s) throw new Error("Sale not found");
        setSale(s as Sale);

        const { data: l } = await supabase
          .from("as_sale_items")
          .select("id, qty, unit_price_kobo, line_total_kobo, as_inventory_items(name, unit)")
          .eq("sale_id", id);
        setLines(((l ?? []) as unknown) as SaleLine[]);

        const { data: b } = await supabase
          .from("as_businesses")
          .select("name, location")
          .eq("id", biz)
          .single();
        if (b) setBusiness(b as Business);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load receipt");
      } finally {
        setLoading(false);
      }
    })();
  }, [biz, id]);

  if (!biz) return <BizMissing />;

  return (
    <div className={ui.page}>
      {/* Print stylesheet: show only the receipt card. */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              body > header, .bottom-nav, .no-print { display: none !important; }
              body { background: #fff !important; }
              .receipt-card { box-shadow: none !important; border: 1px solid #ddd !important; }
            }
          `,
        }}
      />

      <div className="no-print mb-4 flex flex-wrap gap-2">
        <Link href={`/trader/sales?biz=${biz}`} className={ui.btnIcon}>
          ← Sales
        </Link>
        <button onClick={() => window.print()} className={ui.btnPrimary}>
          🖨️ Print receipt
        </button>
      </div>

      {loading ? (
        <div className={`${ui.card} py-12 text-center`}>
          <p className={ui.muted}>Loading receipt…</p>
        </div>
      ) : error || !sale ? (
        <div className={ui.error}>{error ?? "Sale not found"}</div>
      ) : (
        <div className={`${ui.card} receipt-card`}>
          <div className="text-center">
            <p className="text-2xl font-black tracking-tight text-neutral-900">
              {business?.name ?? "AgriSphere Trader"}
            </p>
            {business?.location && (
              <p className={ui.muted}>{business.location}</p>
            )}
            <p className={`${ui.muted} mt-1`}>🧾 Sales Receipt</p>
          </div>

          <div className="mt-4 space-y-1 border-y border-dashed border-neutral-200 py-3 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Receipt no</span>
              <span className="font-extrabold">{sale.sale_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Date</span>
              <span className="font-semibold">
                {new Date(sale.created_at).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Customer</span>
              <span className="font-semibold">{sale.customer_name ?? "Walk-in"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-500">Status</span>
              <StatusPill status={sale.payment_status} />
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {lines.map((l) => (
              <div key={l.id} className="flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-bold text-neutral-900">
                    {l.as_inventory_items?.name ?? "Item"}
                  </p>
                  <p className={ui.muted}>
                    {fmtQty(Number(l.qty))} {l.as_inventory_items?.unit ?? ""} ×{" "}
                    {formatNaira(l.unit_price_kobo)}
                  </p>
                </div>
                <p className="shrink-0 font-extrabold text-neutral-900">
                  {formatNaira(l.line_total_kobo)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1 border-t border-dashed border-neutral-200 pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-500">Gross</span>
              <span className="font-semibold">{formatNaira(sale.gross_kobo)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Discount</span>
              <span className="font-semibold">{formatNaira(sale.discount_kobo)}</span>
            </div>
            <div className="flex justify-between text-base">
              <span className="font-extrabold">Total</span>
              <span className="font-black text-green-700">
                {formatNaira(sale.net_kobo)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">
                Paid ({sale.payment_method?.replace("_", " ") ?? "—"})
              </span>
              <span className="font-semibold">{formatNaira(sale.amount_paid_kobo)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Balance</span>
              <span className="font-extrabold">
                {formatNaira(Number(sale.net_kobo) - Number(sale.amount_paid_kobo))}
              </span>
            </div>
          </div>

          {sale.notes && (
            <p className={`${ui.muted} mt-3 text-sm`}>Note: {sale.notes}</p>
          )}
          <p className="mt-4 text-center text-xs text-neutral-400">
            Thank you for your patronage 🌱
          </p>
        </div>
      )}
    </div>
  );
}

export default function ReceiptPage({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<div className={ui.page} />}>
      <ReceiptInner id={params.id} />
    </Suspense>
  );
}
