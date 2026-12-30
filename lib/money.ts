/**
 * Money helpers — ALL money in AgriSphere is stored and computed as INTEGER kobo
 * (1 naira = 100 kobo) in Postgres bigint columns. Never use floats for money.
 */

export const KOBO_PER_NAIRA = 100;

/** Parse a user-entered naira amount (e.g. "3,000.50") into integer kobo. */
export function nairaToKobo(input: number | string): number {
  const n =
    typeof input === "string"
      ? parseFloat(input.replace(/[₦,\s]/g, ""))
      : input;
  if (!Number.isFinite(n) || n < 0) throw new Error("Invalid amount");
  return Math.round(n * KOBO_PER_NAIRA);
}

/** Convert integer kobo back to naira (for display math only). */
export function koboToNaira(kobo: number | bigint): number {
  const k = typeof kobo === "bigint" ? Number(kobo) : kobo;
  return k / KOBO_PER_NAIRA;
}

/** Format integer kobo as ₦1,234.50 */
export function formatNaira(kobo: number | bigint | null | undefined): string {
  const k = kobo == null ? 0 : typeof kobo === "bigint" ? Number(kobo) : kobo;
  return (
    "₦" +
    (k / KOBO_PER_NAIRA).toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/** Format integer kobo as ₦1,234 (no decimals) for compact displays. */
export function formatNairaShort(kobo: number | bigint | null | undefined): string {
  const k = kobo == null ? 0 : typeof kobo === "bigint" ? Number(kobo) : kobo;
  return "₦" + Math.round(k / KOBO_PER_NAIRA).toLocaleString("en-NG");
}

/** Safe integer addition of kobo amounts. */
export function addKobo(...amounts: (number | bigint)[]): number {
  return amounts.reduce<number>(
    (sum, a) => sum + (typeof a === "bigint" ? Number(a) : a),
    0
  );
}

/** Validate that a kobo value is a safe non-negative integer. */
export function assertKobo(value: unknown): asserts value is number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error("Amount must be a non-negative integer number of kobo");
  }
}
