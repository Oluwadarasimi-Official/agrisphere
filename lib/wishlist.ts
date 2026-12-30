/**
 * Local wishlist (heart toggles on product cards). Stored in localStorage
 * because there is no server-side favorites table in the schema.
 */
"use client";

const KEY = "as-wishlist-v1";
export const WISHLIST_CHANGED_EVENT = "as-wishlist-changed";

function read(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export function getWishlist(): string[] {
  return read();
}

export function isWishlisted(productId: string): boolean {
  return read().includes(productId);
}

export function toggleWishlist(productId: string): boolean {
  const list = read();
  const has = list.includes(productId);
  const next = has ? list.filter((id) => id !== productId) : [...list, productId];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(WISHLIST_CHANGED_EVENT));
  }
  return !has;
}
