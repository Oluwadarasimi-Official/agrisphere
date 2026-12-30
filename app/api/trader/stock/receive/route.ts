import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { nairaToKobo } from "@/lib/money";
import { receiveStock } from "@/lib/trader";

const WRITE_ROLES = ["owner", "manager", "inventory_staff"];

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

/**
 * POST /api/trader/stock/receive?biz=
 * { item_id, qty, unit_cost (naira), supplier_id?, expiry_date?, note? }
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
    const unitCostKobo = nairaToKobo(body.unit_cost ?? 0);
    const note = body.note ? String(body.note).slice(0, 500) : null;
    const expiryDate = body.expiry_date ? String(body.expiry_date) : null;

    // Item must belong to this business.
    const { data: item, error: itemErr } = await ctx.supabase
      .from("as_inventory_items")
      .select("id")
      .eq("id", itemId)
      .eq("business_id", businessId)
      .single();
    if (itemErr || !item) throw new Error("Item not found in this business");

    const { batchId } = await receiveStock(ctx.supabase, {
      businessId,
      itemId,
      qty,
      unitCostKobo,
      createdBy: ctx.userId,
      note,
      expiryDate,
    });

    return NextResponse.json({ ok: true, batch_id: batchId }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
