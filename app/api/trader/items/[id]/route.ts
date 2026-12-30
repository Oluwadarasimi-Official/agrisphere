import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { nairaToKobo } from "@/lib/money";

const WRITE_ROLES = ["owner", "manager", "inventory_staff"];

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

/** GET /api/trader/items/[id]?biz= → item + on_hand + batches */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);

    const { data: item, error } = await ctx.supabase
      .from("as_inventory_items")
      .select(
        "id, name, sku, unit, reorder_level, selling_price_kobo, supplier_id, expiry_date, is_active, created_at"
      )
      .eq("id", params.id)
      .eq("business_id", businessId)
      .single();
    if (error || !item) throw new Error("Item not found");

    const { data: batches, error: bErr } = await ctx.supabase
      .from("as_inventory_batches")
      .select("id, quantity, remaining_qty, total_cost_kobo, remaining_cost_kobo, received_at, expiry_date")
      .eq("item_id", params.id)
      .eq("business_id", businessId)
      .order("received_at", { ascending: true });
    if (bErr) throw bErr;

    const onHand = (batches ?? []).reduce(
      (s, b) => s + Number(b.remaining_qty),
      0
    );

    return NextResponse.json({ item: { ...item, on_hand: onHand }, batches: batches ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** PATCH /api/trader/items/[id]?biz= { name?, unit?, reorder_level?, selling_price (naira)?, supplier_id?, expiry_date?, is_active? } */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, WRITE_ROLES);

    const body = await req.json();
    const patch: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) throw new Error("Item name cannot be empty");
      patch.name = name;
    }
    if (body.unit !== undefined) patch.unit = String(body.unit).trim() || "item";
    if (body.reorder_level !== undefined) {
      const r = Number(body.reorder_level);
      if (!Number.isFinite(r) || r < 0) throw new Error("Reorder level must be non-negative");
      patch.reorder_level = r;
    }
    if (body.selling_price !== undefined) {
      patch.selling_price_kobo = nairaToKobo(body.selling_price);
    }
    if (body.supplier_id !== undefined) {
      const sid = body.supplier_id ? String(body.supplier_id) : null;
      if (sid) {
        const { data: sup } = await ctx.supabase
          .from("as_suppliers")
          .select("id")
          .eq("id", sid)
          .eq("business_id", businessId)
          .single();
        if (!sup) throw new Error("Supplier not found in this business");
      }
      patch.supplier_id = sid;
    }
    if (body.expiry_date !== undefined) {
      patch.expiry_date = body.expiry_date ? String(body.expiry_date) : null;
    }
    if (body.is_active !== undefined) patch.is_active = Boolean(body.is_active);

    if (!Object.keys(patch).length) throw new Error("Nothing to update");

    const { data, error } = await ctx.supabase
      .from("as_inventory_items")
      .update(patch)
      .eq("id", params.id)
      .eq("business_id", businessId)
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Item not found");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
