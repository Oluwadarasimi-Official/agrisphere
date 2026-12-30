"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toggleWishlist } from "@/lib/wishlist";

export interface CategoryChip {
  id: string;
  name: string;
  slug: string;
}

function buildQuery(sp: URLSearchParams, updates: Record<string, string | null>): string {
  const next = new URLSearchParams(sp.toString());
  for (const [k, v] of Object.entries(updates)) {
    if (v === null || v === "") next.delete(k);
    else next.set(k, v);
  }
  return next.toString() ? `?${next.toString()}` : "";
}

/** Heart overlay on product cards — toggles the local wishlist. */
export function WishlistHeart({ productId, title }: { productId: string; title: string }) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const sync = () => {
      try {
        const raw = localStorage.getItem("as-wishlist-v1");
        const list: unknown = JSON.parse(raw ?? "[]");
        setActive(Array.isArray(list) && list.includes(productId));
      } catch {
        setActive(false);
      }
    };
    sync();
    window.addEventListener("as-wishlist-changed", sync);
    return () => window.removeEventListener("as-wishlist-changed", sync);
  }, [productId]);

  return (
    <button
      type="button"
      aria-label={active ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`}
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setActive(toggleWishlist(productId));
      }}
      className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-xl shadow-md transition active:scale-95"
    >
      <span className={active ? "text-red-500" : "text-gray-800"}>
        {active ? "♥" : "♡"}
      </span>
    </button>
  );
}

/** Search + Filters button + category chips, in the screenshot's visual language. */
export function MarketFilters({
  categories,
  initialQ,
}: {
  categories: CategoryChip[];
  initialQ: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [showFilters, setShowFilters] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
  }, [searchParams]);

  const debouncedSearch = useCallback(
    (value: string) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        router.push(`/market${buildQuery(searchParams, { q: value.trim() || null })}`);
      }, 450);
    },
    [router, searchParams]
  );

  const activeCat = searchParams.get("cat") ?? "";
  const sort = searchParams.get("sort") ?? "new";
  const inStock = searchParams.get("instock") === "1";

  const go = (updates: Record<string, string | null>) =>
    router.push(`/market${buildQuery(searchParams, updates)}`);

  return (
    <div className="space-y-3">
      <div className="flex gap-2.5">
        <form
          className="flex flex-1 items-center gap-2 rounded-2xl bg-white px-4 py-1 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (timer.current) clearTimeout(timer.current);
            go({ q: q.trim() || null });
          }}
        >
          <span aria-hidden className="text-gray-400">🔍</span>
          <input
            className="w-full bg-transparent py-3 text-[15px] text-gray-900 outline-none placeholder:text-gray-400"
            placeholder="Search products, tags, locations…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              debouncedSearch(e.target.value);
            }}
            aria-label="Search products"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                go({ q: null });
              }}
              className="text-gray-400"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </form>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          aria-expanded={showFilters}
          className={`flex shrink-0 items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-bold shadow-sm transition active:scale-95 ${
            showFilters || sort !== "new" || inStock
              ? "bg-green-700 text-white"
              : "bg-white text-gray-800"
          }`}
        >
          <span aria-hidden>☰</span> Filters
        </button>
      </div>

      {showFilters && (
        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-green-700">
            Sort by
          </p>
          <div className="flex flex-wrap gap-2">
            {[
              { v: "new", label: "Newest" },
              { v: "price_asc", label: "Price: low → high" },
              { v: "price_desc", label: "Price: high → low" },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                onClick={() => go({ sort: o.v === "new" ? null : o.v })}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                  sort === o.v ? "bg-green-700 text-white" : "bg-gray-100 text-gray-600"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => go({ instock: e.target.checked ? "1" : null })}
              className="h-5 w-5 accent-green-700"
            />
            <span className="text-sm font-semibold text-gray-700">In stock only</span>
          </label>
        </div>
      )}

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => go({ cat: null })}
          className={`shrink-0 rounded-full px-5 py-2.5 text-[15px] font-bold shadow-sm transition ${
            activeCat === "" ? "bg-green-700 text-white" : "bg-white text-gray-500"
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            type="button"
            key={c.id}
            onClick={() => go({ cat: c.slug })}
            className={`shrink-0 rounded-full px-5 py-2.5 text-[15px] font-bold shadow-sm transition ${
              activeCat === c.slug ? "bg-green-700 text-white" : "bg-white text-gray-500"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
