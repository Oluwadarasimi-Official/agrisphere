"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addToCart } from "@/lib/cart";

/** Quantity stepper + Add to cart. */
export function BuyBox({
  productId,
  title,
  stock,
}: {
  productId: string;
  title: string;
  stock: number;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const max = Math.max(1, Math.min(999, stock));

  const add = () => {
    addToCart(productId, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="rounded-[1.75rem] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-green-700">
            Quantity
          </p>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQty((n) => Math.max(1, n - 1))}
              disabled={qty <= 1}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xl font-bold text-gray-700 disabled:opacity-40"
            >
              −
            </button>
            <span className="w-8 text-center text-lg font-extrabold text-gray-900">
              {qty}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQty((n) => Math.min(max, n + 1))}
              disabled={qty >= max}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xl font-bold text-gray-700 disabled:opacity-40"
            >
              +
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-500">
          {stock > 0 ? (
            <>
              <span className="font-bold text-gray-800">{stock}</span> available
            </>
          ) : (
            <span className="font-bold text-red-600">Out of stock</span>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={add}
        disabled={stock <= 0}
        className="mt-4 w-full rounded-full bg-green-700 py-3.5 text-[16px] font-bold text-white shadow transition active:scale-[0.98] disabled:opacity-40"
      >
        {added ? "✓ Added to cart" : "Add to cart"}
      </button>
      {added && (
        <button
          type="button"
          onClick={() => router.push("/cart")}
          className="mt-2 w-full rounded-full border-2 border-green-700 py-3 text-[15px] font-bold text-green-700"
        >
          Go to cart →
        </button>
      )}
      <span className="sr-only">{title}</span>
    </div>
  );
}

/** Opens (or creates) a conversation with the seller, then jumps to messages. */
export function ChatWithSellerButton({
  sellerId,
  sellerName,
}: {
  sellerId: string;
  sellerName: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chat = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otherUserId: sellerId }),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not start the chat");
      router.push(`/messages/${json.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the chat");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={chat}
        disabled={loading}
        className="w-full rounded-full border-2 border-green-700 py-3 text-[15px] font-bold text-green-700 transition active:scale-[0.98] disabled:opacity-50"
      >
        {loading ? "Opening chat…" : `💬 Chat with ${sellerName}`}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

/** Leave / update your rating for a product (one per buyer). */
export function ReviewForm({
  productId,
  existing,
}: {
  productId: string;
  existing: { rating: number; comment: string | null } | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      setError("Please tap a star rating first.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, rating, comment }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Could not save your review");
      setDone(true);
      router.refresh();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Could not save your review");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[1.75rem] bg-white p-5 shadow-sm">
      <p className="text-base font-bold text-gray-900">
        {existing ? "Update your review" : "Rate this product"}
      </p>
      <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => setRating(n)}
            className={`text-3xl transition active:scale-90 ${
              n <= rating ? "text-amber-500" : "text-gray-300"
            }`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        className="mt-3 w-full rounded-2xl bg-gray-50 px-4 py-3 text-[15px] outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-green-500"
        rows={3}
        placeholder="What did you think of it? (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={2000}
      />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {done && <p className="mt-2 text-sm font-semibold text-green-700">✓ Review saved</p>}
      <button
        type="submit"
        disabled={saving}
        className="mt-3 w-full rounded-full bg-green-700 py-3 text-[15px] font-bold text-white transition active:scale-[0.98] disabled:opacity-50"
      >
        {saving ? "Saving…" : existing ? "Update review" : "Submit review"}
      </button>
    </form>
  );
}
