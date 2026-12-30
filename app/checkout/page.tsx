"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCart, clearCart, type CartLine } from "@/lib/cart";
import { formatNaira } from "@/lib/money";

interface CheckoutProduct {
  id: string;
  title: string;
  price_kobo: number;
  unit: string;
  stock: number;
  is_active: boolean;
  seller_id: string;
}

const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "cash", label: "Cash on delivery / pickup" },
  { value: "card", label: "Card" },
  { value: "mobile_money", label: "Mobile money" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [products, setProducts] = useState<Map<string, CheckoutProduct>>(new Map());
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState("bank_transfer");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cart = getCart();
    setLines(cart);
    if (cart.length === 0) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch(
          `/api/products?ids=${cart.map((l) => l.productId).join(",")}&pageSize=100`
        );
        const json = (await res.json()) as { items?: CheckoutProduct[] };
        setProducts(new Map((json.items ?? []).map((p) => [p.id, p])));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const validLines = lines.filter((l) => {
    const p = products.get(l.productId);
    return p && p.is_active && p.stock >= l.qty;
  });
  const subtotal = validLines.reduce(
    (sum, l) => sum + (products.get(l.productId)?.price_kobo ?? 0) * l.qty,
    0
  );
  const sellerCount = new Set(
    validLines.map((l) => products.get(l.productId)?.seller_id)
  ).size;

  const placeOrder = async () => {
    if (validLines.length === 0) {
      setError("Your cart has no available items.");
      return;
    }
    if (address.trim().length < 10) {
      setError("Please enter your full delivery address.");
      return;
    }
    setPlacing(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: validLines.map((l) => ({ productId: l.productId, qty: l.qty })),
          shippingAddress: address.trim(),
          paymentMethod: method,
        }),
      });
      const json = (await res.json()) as {
        orders?: { id: string; order_number: string }[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Could not place your order");
      clearCart();
      const first = json.orders?.[0];
      router.push(first ? `/orders/${first.id}` : "/orders");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place your order");
    } finally {
      setPlacing(false);
    }
  };

  if (!loading && lines.length === 0) {
    return (
      <div className="page">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">Checkout</h1>
        <div className="mt-6 rounded-[1.75rem] bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-bold text-gray-900">Nothing to check out</p>
          <Link href="/market" className="mt-4 inline-block rounded-full bg-green-700 px-8 py-3 font-bold text-white">
            Back to marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600">
        Trade
      </p>
      <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-gray-900">
        Checkout
      </h1>

      <div className="mt-5 rounded-[1.75rem] bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
          Order summary
        </p>
        <div className="mt-3 space-y-2.5">
          {validLines.map((l) => {
            const p = products.get(l.productId)!;
            return (
              <div key={l.productId} className="flex items-center justify-between text-[15px]">
                <p className="min-w-0 flex-1 truncate font-semibold text-gray-800">
                  {p.title} <span className="text-gray-400">× {l.qty}</span>
                </p>
                <p className="ml-3 font-bold text-gray-900">
                  {formatNaira(p.price_kobo * l.qty)}
                </p>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
          <p className="font-bold text-gray-900">Total</p>
          <p className="text-2xl font-extrabold text-green-700">{formatNaira(subtotal)}</p>
        </div>
        {sellerCount > 1 && (
          <p className="mt-2 text-xs text-gray-500">
            Items from {sellerCount} sellers will be placed as {sellerCount} separate orders.
          </p>
        )}
      </div>

      <div className="mt-4 rounded-[1.75rem] bg-white p-5 shadow-sm">
        <label htmlFor="address" className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
          Delivery address
        </label>
        <textarea
          id="address"
          rows={3}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Street, area, city, state — plus a landmark and phone number"
          className="mt-2 w-full rounded-2xl bg-gray-50 px-4 py-3 text-[15px] outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-green-500"
        />

        <label htmlFor="method" className="mt-4 block text-xs font-bold uppercase tracking-[0.2em] text-green-700">
          Payment method
        </label>
        <select
          id="method"
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="mt-2 w-full rounded-2xl bg-gray-50 px-4 py-3 text-[15px] font-semibold outline-none focus:ring-2 focus:ring-green-500"
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-gray-500">
          Payment is arranged with the seller — nothing is charged on this page.
        </p>
      </div>

      {error && (
        <p className="mt-4 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={placeOrder}
        disabled={placing || validLines.length === 0}
        className="mt-5 w-full rounded-full bg-green-700 py-4 text-[16px] font-bold text-white shadow transition active:scale-[0.98] disabled:opacity-50"
      >
        {placing ? "Placing your order…" : `Place order · ${formatNaira(subtotal)}`}
      </button>
      <Link
        href="/cart"
        className="mt-2 block py-2 text-center text-sm font-bold text-gray-500"
      >
        ← Back to cart
      </Link>
    </div>
  );
}
