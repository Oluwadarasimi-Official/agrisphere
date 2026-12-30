/**
 * Client-side shopping cart, persisted in localStorage.
 * Lines are just { productId, qty } — product data (price/stock) is always
 * fetched fresh from the server so totals are never trusted from the client.
 */
"use client";

export interface CartLine {
  productId: string;
  qty: number;
}

const KEY = "as-cart-v1";
export const CART_CHANGED_EVENT = "as-cart-changed";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function read(): CartLine[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (l): l is CartLine =>
          !!l &&
          typeof l === "object" &&
          typeof (l as CartLine).productId === "string" &&
          Number.isInteger((l as CartLine).qty)
      )
      .map((l) => ({ productId: l.productId, qty: Math.max(1, Math.min(999, l.qty)) }));
  } catch {
    return [];
  }
}

function write(lines: CartLine[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* storage full / unavailable — cart simply won't persist */
  }
  window.dispatchEvent(new CustomEvent(CART_CHANGED_EVENT));
}

export function getCart(): CartLine[] {
  return read();
}

export function addToCart(productId: string, qty = 1): CartLine[] {
  const lines = read();
  const existing = lines.find((l) => l.productId === productId);
  const q = Math.max(1, Math.min(999, Math.floor(qty) || 1));
  if (existing) {
    existing.qty = Math.min(999, existing.qty + q);
  } else {
    lines.push({ productId, qty: q });
  }
  write(lines);
  return lines;
}

export function setQty(productId: string, qty: number): CartLine[] {
  let lines = read();
  if (qty <= 0) {
    lines = lines.filter((l) => l.productId !== productId);
  } else {
    const existing = lines.find((l) => l.productId === productId);
    const q = Math.max(1, Math.min(999, Math.floor(qty)));
    if (existing) existing.qty = q;
    else lines.push({ productId, qty: q });
  }
  write(lines);
  return lines;
}

export function removeFromCart(productId: string): CartLine[] {
  const lines = read().filter((l) => l.productId !== productId);
  write(lines);
  return lines;
}

export function clearCart(): void {
  write([]);
}

export function cartCount(): number {
  return read().reduce((n, l) => n + l.qty, 0);
}
