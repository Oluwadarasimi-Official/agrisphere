"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  getCart,
  setQty,
  removeFromCart,
  clearCart,
  CART_CHANGED_EVENT,
  type CartLine,
} from "@/lib/cart";
import { formatNaira } from "@/lib/money";

interface CartProduct {
  id: string;
  title: string;
  price_kobo: number;
  unit: string;
  stock: number;
  image_url: string | null;
  is_active: boolean;
}

export default function CartPage() {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [products, setProducts] = useState<Map<string, CartProduct>>(new Map());
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const cart = getCart();
    setLines(cart);
    if (cart.length === 0) {
      setProducts(new Map());
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/products?ids=${cart.map((l) => l.productId).join(",")}&pageSize=100`
      );
      const json = (await res.json()) as { items?: CartProduct[] };
      setProducts(new Map((json.items ?? []).map((p) => [p.id, p])));
    } catch {
      /* keep stale product data; totals recompute server-side anyway */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(CART_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(CART_CHANGED_EVENT, refresh);
  }, [refresh]);

  const subtotal = lines.reduce((sum, l) => {
    const p = products.get(l.productId);
    return sum + (p ? p.price_kobo * l.qty : 0);
  }, 0);
  const unavailable = lines.filter((l) => {
    const p = products.get(l.productId);
    return !p || !p.is_active;
  });

  if (!loading && lines.length === 0) {
    return (
      <div className="page">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600">
          Trade
        </p>
        <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-gray-900">
          Your cart
        </h1>
        <div className="mt-6 rounded-[1.75rem] bg-white p-10 text-center shadow-sm">
          <p className="text-5xl">🛒</p>
          <p className="mt-3 text-lg font-bold text-gray-900">Your cart is empty</p>
          <p className="mt-1 text-gray-500">Fresh produce is waiting in the marketplace.</p>
          <Link
            href="/market"
            className="mt-5 inline-block rounded-full bg-green-700 px-8 py-3 font-bold text-white"
          >
            Browse marketplace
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
        Your cart
      </h1>
      <p className="mt-2 text-gray-500">{lines.length} item{lines.length === 1 ? "" : "s"}</p>

      <div className="mt-5 space-y-3">
        {loading && (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-[1.75rem] bg-white shadow-sm" />
            ))}
          </div>
        )}
        {!loading &&
          lines.map((l) => {
            const p = products.get(l.productId);
            if (!p) {
              return (
                <div
                  key={l.productId}
                  className="flex items-center justify-between rounded-[1.75rem] bg-white p-4 shadow-sm"
                >
                  <p className="text-sm text-gray-500">Loading item…</p>
                  <button
                    type="button"
                    onClick={() => removeFromCart(l.productId)}
                    className="text-sm font-bold text-red-600"
                  >
                    Remove
                  </button>
                </div>
              );
            }
            const gone = !p.is_active;
            const overStock = l.qty > p.stock;
            return (
              <div
                key={l.productId}
                className={`rounded-[1.75rem] bg-white p-4 shadow-sm ${gone ? "opacity-60" : ""}`}
              >
                <div className="flex gap-3">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eef4ee] text-3xl">
                    {p.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
                    ) : (
                      <span aria-hidden>🌾</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/market/${p.id}`}
                      className="line-clamp-2 font-bold text-gray-900"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-0.5 text-[15px] font-extrabold text-green-700">
                      {formatNaira(p.price_kobo)}
                      <span className="text-xs font-bold"> / {p.unit}</span>
                    </p>
                    {gone ? (
                      <p className="mt-1 text-xs font-bold text-red-600">
                        No longer available
                      </p>
                    ) : overStock ? (
                      <p className="mt-1 text-xs font-bold text-amber-600">
                        Only {p.stock} in stock
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${p.title} from cart`}
                    onClick={() => removeFromCart(l.productId)}
                    className="self-start text-xl text-gray-400"
                  >
                    🗑
                  </button>
                </div>
                {!gone && (
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQty(l.productId, l.qty - 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-lg font-bold text-gray-700"
                      >
                        −
                      </button>
                      <span className="w-7 text-center font-extrabold text-gray-900">
                        {l.qty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQty(l.productId, Math.min(p.stock, l.qty + 1))}
                        disabled={l.qty >= p.stock}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-lg font-bold text-gray-700 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <p className="font-extrabold text-gray-900">
                      {formatNaira(p.price_kobo * l.qty)}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
      </div>

      {!loading && lines.length > 0 && (
        <div className="mt-5 rounded-[1.75rem] bg-white p-5 shadow-sm">
          {unavailable.length > 0 && (
            <p className="mb-3 rounded-2xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
              {unavailable.length} item{unavailable.length === 1 ? " is" : "s are"} no longer
              available and will be skipped at checkout.
            </p>
          )}
          <div className="flex items-center justify-between">
            <p className="text-gray-500">Subtotal</p>
            <p className="text-2xl font-extrabold text-gray-900">{formatNaira(subtotal)}</p>
          </div>
          <p className="mt-1 text-xs text-gray-400">
            Delivery fees are agreed with the seller after ordering.
          </p>
          <button
            type="button"
            onClick={() => {
              // Drop unavailable items before checkout so the server never sees them.
              for (const l of unavailable) removeFromCart(l.productId);
              router.push("/checkout");
            }}
            disabled={subtotal <= 0}
            className="mt-4 w-full rounded-full bg-green-700 py-3.5 text-[16px] font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
          >
            Checkout →
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Clear your whole cart?")) clearCart();
            }}
            className="mt-2 w-full py-2 text-sm font-bold text-gray-400"
          >
            Clear cart
          </button>
        </div>
      )}
    </div>
  );
}
