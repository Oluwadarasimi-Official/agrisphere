import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";

/**
 * GET /api/trader/alerts?biz= → { alerts: [{ id, name, sku, unit, on_hand, reorder_level, selling_price_kobo }] }
 * Low-stock alerts: on_hand <= reorder_level (active items).
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = req.nextUrl.searchParams.get("biz");
    if (!businessId) throw new Error("Missing ?biz= business id");
    await requireBusinessMember(ctx, businessId);

    const { data: items, error } = await ctx.supabase
      .from("as_inventory_items")
      .select("id, name, sku, unit, reorder_level, selling_price_kobo")
      .eq("business_id", businessId)
      .eq("is_active", true)
      .order("name");
    if (error) throw error;

    const ids = (items ?? []).map((i) => i.id as string);
    const onHand = new Map<string, number>();
    if (ids.length) {
      const { data: batches, error: bErr } = await ctx.supabase
        .from("as_inventory_batches")
        .select("item_id, remaining_qty")
        .eq("business_id", businessId)
        .in("item_id", ids);
      if (bErr) throw bErr;
      for (const b of batches ?? []) {
        const id = b.item_id as string;
        onHand.set(id, (onHand.get(id) ?? 0) + Number(b.remaining_qty));
      }
    }

    const alerts = (items ?? [])
      .map((i) => ({ ...i, on_hand: onHand.get(i.id as string) ?? 0 }))
      .filter((i) => i.on_hand <= Number(i.reorder_level ?? 0));

    return NextResponse.json({ alerts });
  } catch (err) {
    return toErrorResponse(err);
  }
}
