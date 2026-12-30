/**
 * Trader finance helpers (server-side).
 *
 * NOTE: This module is a temporary home for `receiveStock` until the POS team
 * ships `lib/trader.ts`. Once available, swap the import in
 * `app/api/trader/purchases/route.ts` to `@/lib/trader` — the signature below
 * is designed to match: receiveStock({ supabase, businessId, itemId, qty,
 * totalCostKobo, kind, referenceType, referenceId, createdBy, expiryDate }).
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface ReceiveStockInput {
  supabase: SupabaseClient;
  businessId: string;
  itemId: string;
  /** Quantity received (may be fractional, e.g. kg). */
  qty: number;
  /** Total cost of the received quantity, in integer kobo. */
  totalCostKobo: number;
  /** "purchase" (default) → movement type 'purchase'; "return" → 'return_in'. */
  kind?: "purchase" | "return";
  referenceType?: string;
  referenceId?: string;
  createdBy?: string | null;
  expiryDate?: string | null;
}

/**
 * Receive stock into inventory: creates an `as_inventory_batches` row
 * (full qty as remaining, full cost as remaining cost) plus an
 * `as_stock_movements` row. Throws on failure.
 */
export async function receiveStock(input: ReceiveStockInput): Promise<string> {
  const {
    supabase,
    businessId,
    itemId,
    qty,
    kind = "purchase",
    referenceType,
    referenceId,
    createdBy,
    expiryDate,
  } = input;

  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error("Quantity must be a positive number");
  }
  const costKobo = Math.round(input.totalCostKobo);
  if (!Number.isInteger(costKobo) || costKobo < 0) {
    throw new Error("Cost must be a non-negative integer number of kobo");
  }

  const { data: batch, error: batchErr } = await supabase
    .from("as_inventory_batches")
    .insert({
      item_id: itemId,
      business_id: businessId,
      quantity: qty,
      remaining_qty: qty,
      total_cost_kobo: costKobo,
      remaining_cost_kobo: costKobo,
      expiry_date: expiryDate ?? null,
    })
    .select("id")
    .single();

  if (batchErr || !batch) {
    throw new Error(batchErr?.message ?? "Could not create inventory batch");
  }

  const { error: movErr } = await supabase.from("as_stock_movements").insert({
    business_id: businessId,
    item_id: itemId,
    batch_id: batch.id,
    type: kind === "return" ? "return_in" : "purchase",
    qty,
    reference_type: referenceType ?? (kind === "return" ? "return" : "purchase"),
    reference_id: referenceId ?? null,
    note: null,
    created_by: createdBy ?? null,
  });

  if (movErr) throw new Error(movErr.message);
  return batch.id as string;
}

/** Record a non-restocked return movement (paper trail only — stock unchanged). */
export async function recordReturnOutMovement(opts: {
  supabase: SupabaseClient;
  businessId: string;
  itemId: string;
  qty: number;
  returnId: string;
  createdBy?: string | null;
}): Promise<void> {
  const { supabase, businessId, itemId, qty, returnId, createdBy } = opts;
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error("Quantity must be a positive number");
  }
  const { error } = await supabase.from("as_stock_movements").insert({
    business_id: businessId,
    item_id: itemId,
    batch_id: null,
    type: "return_out",
    qty,
    reference_type: "return",
    reference_id: returnId,
    note: "Returned item not restocked",
    created_by: createdBy ?? null,
  });
  if (error) throw new Error(error.message);
}

export type DebtStatus = "open" | "partial" | "settled";

/** Derive debt status from balance vs paid amounts. */
export function debtStatusFor(balanceKobo: number, paidKobo: number): DebtStatus {
  if (balanceKobo <= 0) return "settled";
  if (paidKobo > 0) return "partial";
  return "open";
}

/** Write a row to as_audit_log. Never throws — audit must not break the flow. */
export async function writeAuditLog(
  supabase: SupabaseClient,
  entry: {
    businessId: string;
    actorId: string;
    action: string;
    entityType?: string;
    entityId?: string;
    details?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    await supabase.from("as_audit_log").insert({
      business_id: entry.businessId,
      actor_id: entry.actorId,
      action: entry.action,
      entity_type: entry.entityType ?? null,
      entity_id: entry.entityId ?? null,
      details: entry.details ?? {},
    });
  } catch (e) {
    console.error("[audit]", e);
  }
}
