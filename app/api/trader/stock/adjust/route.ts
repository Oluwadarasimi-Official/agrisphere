import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { computeSaleAllocations } from "@/lib/trader";

const WRITE_ROLES = ["owner", "manager", "inventory_staff"];

const REASONS = ["damage", "spoilage", "adjustment"] as const;
type Reason = (typeof REASONS)[number];

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

/**
 * POST /api/trader/stock/adjust?biz=
 * { item_id, qty (signed; negative removes stock), reason: damage|spoilage|adjustment, note? }
 *
 * Negative qty consumes FIFO oldest-first (damage/spoilage/adjustment-down).
 * Positive qty creates a zero-cost batch (adjustment-up).
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, WRITE_ROLES);

    const body = await req.json();
    const itemId = String(body.item_id ?? "");
    if (!itemId) throw new Error("item_id is required");
    const qty = Number(body.qty);
    if (!Number.isFinite(qty) || qty === 0) {
      throw new Error("Quantity must be a non-zero number");
    }
    const reason = String(body.reason ?? "adjustment") as Reason;
    if (!REASONS.includes(reason)) throw new Error("Invalid reason");
    const note = body.note ? String(body.note).slice(0, 500) : null;

    // Item must belong to this business.
    const { data: item, error: itemErr } = await ctx.supabase
      .from("as_inventory_items")
      .select("id")
      .eq("id", itemId)
      .eq("business_id", businessId)
      .single();
    if (itemErr || !item) throw new Error("Item not found in this business");

    if (qty < 0) {
      // Consume FIFO oldest-first.
      const take = Math.abs(qty);
      const [alloc] = await computeSaleAllocations(ctx.supabase, businessId, [
        { itemId, qty: take },
      ]);

      const batchIds = alloc.allocations.map((a) => a.batchId);
      const { data: batches, error: bErr } = await ctx.supabase
        .from("as_inventory_batches")
        .select("id, remaining_qty, remaining_cost_kobo")
        .eq("business_id", businessId)
        .in("id", batchIds);
      if (bErr) throw new Error(bErr.message);
      const snap = new Map(
        (batches ?? []).map((b) => [
          b.id as string,
          {
            remainingQty: Number(b.remaining_qty),
            remainingCostKobo: Number(b.remaining_cost_kobo),
          },
        ])
      );

      for (const a of alloc.allocations) {
        const s = snap.get(a.batchId);
        if (!s) throw new Error("Batch disappeared during adjustment");
        const newQty = Math.max(0, s.remainingQty - a.qty);
        const newCost = Math.max(0, s.remainingCostKobo - a.costKobo);
        const { error: uErr } = await ctx.supabase
          .from("as_inventory_batches")
          .update({ remaining_qty: newQty, remaining_cost_kobo: newCost })
          .eq("id", a.batchId);
        if (uErr) throw new Error(uErr.message);
        const { error: mErr } = await ctx.supabase
          .from("as_stock_movements")
          .insert({
            business_id: businessId,
            item_id: itemId,
            batch_id: a.batchId,
            type: reason,
            qty: -a.qty,
            reference_type: "adjustment",
            reference_id: null,
            note: note ?? `Stock ${reason}: -${a.qty}`,
            created_by: ctx.userId,
          });
        if (mErr) throw new Error(mErr.message);
      }

      return NextResponse.json({ ok: true, removed: take });
    }

    // Positive adjustment → zero-cost batch (stock found / counted).
    const { data: batch, error: batchErr } = await ctx.supabase
      .from("as_inventory_batches")
      .insert({
        item_id: itemId,
        business_id: businessId,
        quantity: qty,
        remaining_qty: qty,
        total_cost_kobo: 0,
        remaining_cost_kobo: 0,
      })
      .select("id")
      .single();
    if (batchErr || !batch) {
      throw new Error(batchErr?.message ?? "Could not create adjustment batch");
    }
    const { error: mErr } = await ctx.supabase
      .from("as_stock_movements")
      .insert({
        business_id: businessId,
        item_id: itemId,
        batch_id: batch.id,
        type: "adjustment",
        qty,
        reference_type: "adjustment",
        reference_id: null,
        note: note ?? "Stock adjustment (add)",
        created_by: ctx.userId,
      });
    if (mErr) throw new Error(mErr.message);

    return NextResponse.json({ ok: true, added: qty, batch_id: batch.id });
  } catch (err) {
    return toErrorResponse(err);
  }
}
