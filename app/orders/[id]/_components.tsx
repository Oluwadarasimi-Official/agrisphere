"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrderStatus } from "@/lib/types";

const NEXT_ACTIONS: Record<OrderStatus, { status: OrderStatus; label: string; danger?: boolean }[]> = {
  pending: [
    { status: "confirmed", label: "✓ Confirm order" },
    { status: "cancelled", label: "Cancel order", danger: true },
  ],
  confirmed: [
    { status: "shipped", label: "🚚 Mark as shipped" },
    { status: "cancelled", label: "Cancel order", danger: true },
  ],
  shipped: [{ status: "delivered", label: "📬 Mark as delivered" }],
  delivered: [],
  cancelled: [],
};

/** Seller/admin buttons to advance an order's status. */
export function OrderActions({
  orderId,
  current,
}: {
  orderId: string;
  current: OrderStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const actions = NEXT_ACTIONS[current] ?? [];
  if (actions.length === 0) return null;

  const run = async (status: OrderStatus, label: string) => {
    if (status === "cancelled" && !window.confirm("Cancel this order? Stock will be returned to the listing.")) {
      return;
    }
    setBusy(status);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || `Could not ${label.toLowerCase()}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update the order");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mt-4 rounded-[1.75rem] bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
        Manage order
      </p>
      <div className="mt-3 space-y-2">
        {actions.map((a) => (
          <button
            key={a.status}
            type="button"
            disabled={busy !== null}
            onClick={() => run(a.status, a.label)}
            className={`w-full rounded-full py-3 text-[15px] font-bold transition active:scale-[0.98] disabled:opacity-50 ${
              a.danger
                ? "border-2 border-red-200 text-red-600"
                : "bg-green-700 text-white"
            }`}
          >
            {busy === a.status ? "Updating…" : a.label}
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
