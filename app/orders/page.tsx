import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import type { OrderStatus } from "@/lib/types";
import { StatusBadge } from "./_components";

export const metadata = { title: "My orders — AgriSphere" };

interface OrderRow {
  id: string;
  order_number: string;
  subtotal_kobo: number;
  status: OrderStatus;
  payment_method: string;
  created_at: string;
  buyer: { full_name: string } | null;
  seller: { full_name: string; business_name: string | null } | null;
}

const ORDER_LIST_SELECT = [
  "id",
  "order_number",
  "subtotal_kobo",
  "status",
  "payment_method",
  "created_at",
  "buyer:as_profiles!as_orders_buyer_id_fkey(full_name)",
  "seller:as_profiles!as_orders_seller_id_fkey(full_name, business_name)",
].join(",");

function OrderCard({ o, asSeller }: { o: OrderRow; asSeller: boolean }) {
  const other = asSeller
    ? o.buyer?.full_name || "Buyer"
    : o.seller?.business_name || o.seller?.full_name || "Seller";
  return (
    <Link
      href={`/orders/${o.id}`}
      className="block rounded-[1.75rem] bg-white p-5 shadow-sm transition active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-extrabold text-gray-900">{o.order_number}</p>
          <p className="mt-0.5 text-sm text-gray-500">
            {asSeller ? "Buyer" : "Seller"}: {other}
          </p>
        </div>
        <StatusBadge status={o.status} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <p className="text-sm text-gray-400">
          {new Date(o.created_at).toLocaleDateString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
        <p className="text-lg font-extrabold text-green-700">
          {formatNaira(o.subtotal_kobo)}
        </p>
      </div>
    </Link>
  );
}

export default async function OrdersPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="page">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">Orders</h1>
        <div className="mt-6 rounded-[1.75rem] bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-bold text-gray-900">Sign in to see your orders</p>
          <p className="mt-1 text-gray-500">Your purchases and sales will appear here.</p>
        </div>
      </div>
    );
  }

  const { data: purchases } = await supabase
    .from("as_orders")
    .select(ORDER_LIST_SELECT)
    .eq("buyer_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const { data: sales } = await supabase
    .from("as_orders")
    .select(ORDER_LIST_SELECT)
    .eq("seller_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const purchaseList = (purchases ?? []) as unknown as OrderRow[];
  const salesList = (sales ?? []) as unknown as OrderRow[];

  return (
    <div className="page">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600">
        Trade
      </p>
      <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-gray-900">
        Orders
      </h1>

      {purchaseList.length === 0 && salesList.length === 0 ? (
        <div className="mt-6 rounded-[1.75rem] bg-white p-10 text-center shadow-sm">
          <p className="text-5xl">📦</p>
          <p className="mt-3 text-lg font-bold text-gray-900">No orders yet</p>
          <p className="mt-1 text-gray-500">
            When you buy or sell something, it will show up here.
          </p>
          <Link
            href="/market"
            className="mt-5 inline-block rounded-full bg-green-700 px-8 py-3 font-bold text-white"
          >
            Browse marketplace
          </Link>
        </div>
      ) : (
        <>
          <h2 className="mb-3 mt-6 text-xl font-extrabold text-gray-900">
            My purchases
          </h2>
          {purchaseList.length === 0 ? (
            <p className="rounded-[1.75rem] bg-white p-5 text-center text-sm text-gray-500 shadow-sm">
              You haven't bought anything yet.
            </p>
          ) : (
            <div className="space-y-3">
              {purchaseList.map((o) => (
                <OrderCard key={o.id} o={o} asSeller={false} />
              ))}
            </div>
          )}

          {salesList.length > 0 && (
            <>
              <h2 className="mb-3 mt-8 text-xl font-extrabold text-gray-900">
                Sales
              </h2>
              <div className="space-y-3">
                {salesList.map((o) => (
                  <OrderCard key={o.id} o={o} asSeller />
                ))}
              </div>
            </>
          )}
          {salesList.length === 0 && (
            <Link
              href="/sell"
              className="mt-8 block rounded-[1.75rem] bg-green-700 p-5 text-center font-bold text-white shadow-sm"
            >
              + Start selling on AgriSphere
            </Link>
          )}
        </>
      )}
    </div>
  );
}
