/**
 * Shared Trader POS server helpers — inventory + sales.
 *
 * STABLE API (imported by the finance module — do not change these
 * signatures without coordinating with the finance team):
 *   - receiveStock(supabase, { businessId, itemId, qty, unitCostKobo, createdBy, note?, expiryDate? }) → { batchId }
 *   - computeSaleAllocations(supabase, businessId, items) → SaleAllocation[]
 *
 * All money in INTEGER kobo. Stock movements use signed qty:
 * positive = stock added, negative = stock removed.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { allocateFifo, type FifoLot } from "@/lib/finance";

/* ============================== receiveStock ============================== */

export interface ReceiveStockParams {
  businessId: string;
  itemId: string;
  /** Quantity received (may be fractional, e.g. kg). Must be > 0. */
  qty: number;
  /** Cost per unit in integer kobo. */
  unitCostKobo: number;
  /** Profile id of the user receiving stock. */
  createdBy?: string | null;
  note?: string | null;
  expiryDate?: string | null;
}

/**
 * Receive stock into inventory: inserts an `as_inventory_batches` row
 * (quantity = remaining_qty = qty, total_cost_kobo = remaining_cost_kobo =
 * round(qty * unitCostKobo)) plus an `as_stock_movements` row of type
 * 'purchase'. Throws on invalid input or DB error.
 */
export async function receiveStock(
  supabase: SupabaseClient,
  params: ReceiveStockParams
): Promise<{ batchId: string }> {
  const { businessId, itemId, qty, unitCostKobo, createdBy, note, expiryDate } =
    params;

  if (!businessId || !itemId) throw new Error("businessId and itemId are required");
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error("Quantity must be a positive number");
  }
  if (!Number.isInteger(unitCostKobo) || unitCostKobo < 0) {
    throw new Error("Unit cost must be a non-negative integer number of kobo");
  }

  const totalCostKobo = Math.round(qty * unitCostKobo);

  const { data: batch, error: batchErr } = await supabase
    .from("as_inventory_batches")
    .insert({
      item_id: itemId,
      business_id: businessId,
      quantity: qty,
      remaining_qty: qty,
      total_cost_kobo: totalCostKobo,
      remaining_cost_kobo: totalCostKobo,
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
    type: "purchase",
    qty,
    reference_type: "purchase",
    reference_id: null,
    note: note ?? null,
    created_by: createdBy ?? null,
  });
  if (movErr) throw new Error(movErr.message);

  return { batchId: batch.id as string };
}

/* ========================= computeSaleAllocations ========================== */

export interface SaleAllocationInput {
  itemId: string;
  qty: number;
}

export interface BatchAllocation {
  /** Batch row id. */
  batchId: string;
  /** Quantity consumed from this batch. */
  qty: number;
  /** Cost (COGS) of the consumed qty, in integer kobo. */
  costKobo: number;
}

export interface SaleAllocation {
  itemId: string;
  qty: number;
  /** Weighted-average unit cost of the allocated qty, integer kobo (rounded). */
  unitCostKobo: number;
  /** Total COGS for the line, integer kobo. */
  lineCostKobo: number;
  allocations: BatchAllocation[];
}

interface BatchRow {
  id: string;
  remaining_qty: number;
  remaining_cost_kobo: number | bigint;
  received_at: string;
}

/**
 * Compute FIFO stock allocations for a sale (oldest batch first).
 * Loads batches per item ordered by received_at and runs `allocateFifo`,
 * which throws on insufficient stock (prevents overselling).
 *
 * Returns, per item, the batch-level allocations plus line COGS. Callers use
 * these to build the `p_batch_updates` / `p_movements` payloads for the
 * `as_apply_sale` RPC, which re-checks stock inside its transaction.
 */
export async function computeSaleAllocations(
  supabase: SupabaseClient,
  businessId: string,
  items: SaleAllocationInput[]
): Promise<SaleAllocation[]> {
  if (!businessId) throw new Error("businessId is required");
  if (!items.length) throw new Error("At least one sale line is required");

  const out: SaleAllocation[] = [];

  for (const { itemId, qty } of items) {
    if (!itemId) throw new Error("Sale line is missing an item id");
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error("Quantity must be a positive number");
    }

    // Confirm the item belongs to this business and is active.
    const { data: item, error: itemErr } = await supabase
      .from("as_inventory_items")
      .select("id")
      .eq("id", itemId)
      .eq("business_id", businessId)
      .eq("is_active", true)
      .single();
    if (itemErr || !item) {
      throw new Error("Item not found in this business");
    }

    const { data: batches, error: batchErr } = await supabase
      .from("as_inventory_batches")
      .select("id, remaining_qty, remaining_cost_kobo, received_at")
      .eq("business_id", businessId)
      .eq("item_id", itemId)
      .gt("remaining_qty", 0)
      .order("received_at", { ascending: true });
    if (batchErr) throw new Error(batchErr.message);

    const lots: FifoLot[] = (batches ?? []).map((b: BatchRow) => ({
      id: b.id,
      remainingQty: Number(b.remaining_qty),
      remainingCostKobo: Number(b.remaining_cost_kobo),
    }));

    const fifo = allocateFifo(lots, qty); // throws on insufficient stock

    out.push({
      itemId,
      qty,
      unitCostKobo: Math.round(fifo.totalCostKobo / qty),
      lineCostKobo: fifo.totalCostKobo,
      allocations: fifo.allocations.map((a) => ({
        batchId: a.lotId,
        qty: a.qty,
        costKobo: a.costKobo,
      })),
    });
  }

  return out;
}

/**
 * Helper for routes: fetch per-batch current remaining qty/cost, keyed by id.
 * Used to build `p_batch_updates` for the `as_apply_sale` RPC from the
 * allocations returned by `computeSaleAllocations`.
 */
export async function getBatchSnapshot(
  supabase: SupabaseClient,
  businessId: string,
  batchIds: string[]
): Promise<Map<string, { remainingQty: number; remainingCostKobo: number }>> {
  const map = new Map<string, { remainingQty: number; remainingCostKobo: number }>();
  if (!batchIds.length) return map;
  const { data, error } = await supabase
    .from("as_inventory_batches")
    .select("id, remaining_qty, remaining_cost_kobo")
    .eq("business_id", businessId)
    .in("id", batchIds);
  if (error) throw new Error(error.message);
  for (const b of data ?? []) {
    map.set(b.id as string, {
      remainingQty: Number(b.remaining_qty),
      remainingCostKobo: Number(b.remaining_cost_kobo),
    });
  }
  return map;
}
