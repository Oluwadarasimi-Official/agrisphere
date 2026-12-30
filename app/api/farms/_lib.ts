import { AuthError, type AuthedContext } from "@/lib/auth";
import { nairaToKobo } from "@/lib/money";

const UUID_RE = /^[0-9a-f-]{36}$/i;

function assertUuid(id: string, label: string): void {
  if (!UUID_RE.test(id)) throw new AuthError(404, `${label} not found`);
}

export interface OwnedFarm {
  id: string;
  owner_id: string;
  name: string;
  location: string | null;
  size_hectares: number | null;
  created_at: string;
}

/**
 * Fetch a farm and verify the caller owns it (admins may also access).
 * RLS backs this up; this is the explicit server-side check.
 */
export async function getOwnedFarm(
  ctx: AuthedContext,
  farmId: string
): Promise<OwnedFarm> {
  assertUuid(farmId, "Farm");
  const { data, error } = await ctx.supabase
    .from("as_farms")
    .select("id, owner_id, name, location, size_hectares, created_at")
    .eq("id", farmId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new AuthError(404, "Farm not found");
  if (data.owner_id !== ctx.userId && ctx.profile.role !== "admin") {
    throw new AuthError(403, "You do not own this farm");
  }
  return data as OwnedFarm;
}

/** Fetch a child row and confirm it belongs to the given farm. */
export async function getFarmChild(
  ctx: AuthedContext,
  table: string,
  childId: string,
  farmId: string,
  label: string
): Promise<{ id: string }> {
  assertUuid(childId, label);
  const { data, error } = await ctx.supabase
    .from(table)
    .select("id, farm_id")
    .eq("id", childId)
    .maybeSingle();
  if (error) throw error;
  if (!data || (data as { farm_id: string }).farm_id !== farmId) {
    throw new AuthError(404, `${label} not found`);
  }
  return { id: (data as { id: string }).id };
}

/** If a field_id is provided, verify it belongs to the farm. */
export async function assertFieldBelongsToFarm(
  ctx: AuthedContext,
  fieldId: string,
  farmId: string
): Promise<void> {
  await getFarmChild(ctx, "as_fields", fieldId, farmId, "Field");
}

/**
 * Money input: accepts a naira value (converted to integer kobo server-side
 * via nairaToKobo) or an explicit integer-kobo value. Returns undefined when
 * both are absent.
 */
export function parseMoney(
  body: Record<string, unknown>,
  nairaKey: string,
  koboKey: string,
  opts: { required?: boolean; allowZero?: boolean } = {}
): number | undefined {
  const { required = false, allowZero = true } = opts;
  const rawKobo = body[koboKey];
  if (rawKobo !== undefined && rawKobo !== null && rawKobo !== "") {
    const k =
      typeof rawKobo === "number"
        ? rawKobo
        : Number(String(rawKobo).replace(/[,₦\s]/g, ""));
    if (!Number.isInteger(k) || k < 0 || (!allowZero && k === 0)) {
      throw new Error("Invalid amount");
    }
    return k;
  }
  const rawNaira = body[nairaKey];
  if (rawNaira !== undefined && rawNaira !== null && rawNaira !== "") {
    const k = nairaToKobo(rawNaira as string | number);
    if (!allowZero && k === 0) throw new Error("Amount must be greater than zero");
    return k;
  }
  if (required) throw new Error("Amount is required");
  return undefined;
}

/** Validate a YYYY-MM-DD date string. */
export function parseDate(
  value: unknown,
  field: string,
  opts: { required?: boolean } = {}
): string | undefined {
  const { required = false } = opts;
  if (value === undefined || value === null || value === "") {
    if (required) throw new Error(`${field} is required`);
    return undefined;
  }
  const s = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) {
    throw new Error(`${field} must be a valid date (YYYY-MM-DD)`);
  }
  return s;
}

/** Validate a text field (trimmed, length-capped). */
export function parseText(
  value: unknown,
  field: string,
  opts: { required?: boolean; max?: number } = {}
): string | undefined {
  const { required = false, max = 500 } = opts;
  if (value === undefined || value === null || String(value).trim() === "") {
    if (required) throw new Error(`${field} is required`);
    return undefined;
  }
  const s = String(value).trim();
  if (s.length > max) throw new Error(`${field} is too long (max ${max} chars)`);
  return s;
}

/** Validate a non-negative number (for hectares, quantities). */
export function parseNumber(
  value: unknown,
  field: string,
  opts: { required?: boolean; min?: number } = {}
): number | undefined {
  const { required = false, min = 0 } = opts;
  if (value === undefined || value === null || value === "") {
    if (required) throw new Error(`${field} is required`);
    return undefined;
  }
  const n =
    typeof value === "number"
      ? value
      : Number(String(value).replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < min) {
    throw new Error(`${field} must be a number${min > 0 ? ` of at least ${min}` : ""}`);
  }
  return n;
}

/** Validate a value against an allowed enum list. */
export function parseEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
  opts: { required?: boolean } = {}
): T | undefined {
  const { required = false } = opts;
  if (value === undefined || value === null || value === "") {
    if (required) throw new Error(`${field} is required`);
    return undefined;
  }
  const s = String(value).trim();
  if (!(allowed as readonly string[]).includes(s)) {
    throw new Error(`${field} must be one of: ${allowed.join(", ")}`);
  }
  return s as T;
}

/** True when a YYYY-MM-DD date is within `days` days from today (past counts). */
export function isWithinDays(dateStr: string, days: number): boolean {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(due.getTime())) return false;
  return (due.getTime() - today.getTime()) / 86_400_000 <= days;
}

/**
 * Fire a "task due soon" notification via the as_notify_user RPC.
 * Failures are logged, never thrown — a reminder must not break task creation.
 */
export async function notifyTaskDueSoon(
  ctx: AuthedContext,
  farm: OwnedFarm,
  title: string,
  dueDate: string | null
): Promise<void> {
  try {
    const { error } = await ctx.supabase.rpc("as_notify_user", {
      p_user_id: farm.owner_id,
      p_type: "task",
      p_title: "Farm task due soon",
      p_body: dueDate
        ? `"${title}" is due ${dueDate} — ${farm.name}`
        : `"${title}" — ${farm.name}`,
      p_link: `/farm/${farm.id}?tab=tasks`,
    });
    if (error) throw error;
  } catch (err) {
    console.error("[api/farms] as_notify_user failed:", err);
  }
}
