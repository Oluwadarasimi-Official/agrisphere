import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import type { OrderStatus } from "@/lib/types";
import { StatusBadge } from "../_components";
import { OrderActions } from "./_components";

export const metadata = { title: "Order — AgriSphere" };

const ORDER_SELECT = [
  "id",
  "order_number",
  "buyer_id",
  "seller_id",
  "subtotal_kobo",
  "status",
  "payment_method",
  "payment_status",
  "shipping_address",
  "created_at",
  "buyer:as_profiles!as_orders_buyer_id_fkey(full_name, location)",
  "seller:as_profiles!as_orders_seller_id_fkey(full_name, location, business_name)",
].join(",");

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Cash",
  bank_transfer: "Bank transfer",
  card: "Card",
  mobile_money: "Mobile money",
};

const TIMELINE: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];
const STEP_LABELS: Record<OrderStatus, string> = {
  pending: "Placed",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

interface OrderDetail {
  id: string;
  order_number: string;
  buyer_id: string;
  seller_id: string;
  subtotal_kobo: number;
  status: OrderStatus;
  payment_method: string;
  payment_status: string;
  shipping_address: string | null;
  created_at: string;
  buyer: { full_name: string; location: string | null } | null;
  seller: {
    full_name: string;
    location: string | null;
    business_name: string | null;
  } | null;
}

interface OrderItemRow {
  id: string;
  product_id: string | null;
  title: string;
  qty: number;
  unit_price_kobo: number;
  line_total_kobo: number;
}

export default async function OrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: orderData } = await supabase
    .from("as_orders")
    .select(ORDER_SELECT)
    .eq("id", params.id)
    .maybeSingle();
  if (!orderData) notFound();
  const order = orderData as unknown as OrderDetail;

  const { data: itemsData } = await supabase
    .from("as_order_items")
    .select("id, product_id, title, qty, unit_price_kobo, line_total_kobo")
    .eq("order_id", params.id);
  const items = (itemsData ?? []) as unknown as OrderItemRow[];

  const { data: profile } = user
    ? await supabase.from("as_profiles").select("role").eq("id", user.id).maybeSingle()
    : { data: null };
  const canManage =
    user != null &&
    (order.seller_id === user.id || (profile as { role?: string } | null)?.role === "admin");

  const stepIndex =
    order.status === "cancelled" ? -1 : TIMELINE.indexOf(order.status);

  return (
    <div className="page">
      <Link href="/orders" className="mb-4 inline-block text-sm font-bold text-green-700">
        ← All orders
      </Link>

      <div className="rounded-[1.75rem] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
              Order
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">
              {order.order_number}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Placed{" "}
              {new Date(order.created_at).toLocaleDateString("en-NG", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        {/* Status timeline */}
        {order.status === "cancelled" ? (
          <p className="mt-4 rounded-2xl bg-gray-100 p-3 text-center text-sm font-bold text-gray-600">
            This order was cancelled.
          </p>
        ) : (
          <ol className="mt-5 flex items-center">
            {TIMELINE.map((s, i) => {
              const done = i <= stepIndex;
              const current = i === stepIndex;
              return (
                <li key={s} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                        done ? "bg-green-700 text-white" : "bg-gray-100 text-gray-400"
                      } ${current ? "ring-4 ring-green-200" : ""}`}
                    >
                      {done ? "✓" : i + 1}
                    </span>
                    <span
                      className={`mt-1 text-[11px] font-bold ${
                        done ? "text-green-700" : "text-gray-400"
                      }`}
                    >
                      {STEP_LABELS[s]}
                    </span>
                  </div>
                  {i < TIMELINE.length - 1 && (
                    <span
                      className={`mx-1 mb-5 h-0.5 flex-1 rounded ${
                        i < stepIndex ? "bg-green-700" : "bg-gray-100"
                      }`}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {/* Items */}
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-green-700">
          Items ({items.length})
        </p>
        <div className="mt-2 divide-y divide-gray-100">
          {items.map((it) => (
            <div key={it.id} className="flex items-center justify-between py-2.5 text-[15px]">
              <p className="min-w-0 flex-1 truncate font-semibold text-gray-800">
                {it.product_id ? (
                  <Link href={`/market/${it.product_id}`} className="hover:underline">
                    {it.title}
                  </Link>
                ) : (
                  it.title
                )}{" "}
                <span className="text-gray-400">× {it.qty}</span>
              </p>
              <p className="ml-3 font-bold text-gray-900">
                {formatNaira(it.line_total_kobo)}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-gray-100 pt-3">
          <p className="font-bold text-gray-900">Total</p>
          <p className="text-xl font-extrabold text-green-700">
            {formatNaira(order.subtotal_kobo)}
          </p>
        </div>
      </div>

      {/* Parties + payment + address */}
      <div className="mt-4 rounded-[1.75rem] bg-white p-5 shadow-sm">
        <div className="grid gap-4 text-[15px] sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
              Seller
            </p>
            <p className="mt-1 font-bold text-gray-900">
              {order.seller?.business_name || order.seller?.full_name || "Seller"}
            </p>
            <p className="text-sm text-gray-500">
              {order.seller?.location || "Nigeria"}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
              Buyer
            </p>
            <p className="mt-1 font-bold text-gray-900">
              {order.buyer?.full_name || "Buyer"}
            </p>
            <p className="text-sm text-gray-500">{order.buyer?.location || ""}</p>
          </div>
        </div>
        <div className="mt-4 border-t border-gray-100 pt-4 text-[15px]">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
            Payment
          </p>
          <p className="mt-1 font-semibold text-gray-800">
            {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}
            <span className="ml-2 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {order.payment_status === "confirmed" ? "Paid" : "Pending"}
            </span>
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Payment is arranged directly with the seller.
          </p>
        </div>
        {order.shipping_address && (
          <div className="mt-4 border-t border-gray-100 pt-4 text-[15px]">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
              Delivery address
            </p>
            <p className="mt-1 whitespace-pre-wrap text-gray-800">
              {order.shipping_address}
            </p>
          </div>
        )}
      </div>

      {canManage && <OrderActions orderId={order.id} current={order.status} />}
    </div>
  );
}
