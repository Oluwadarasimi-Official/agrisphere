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

/** On-hand quantity per item id, summed from batch remaining_qty. */
async function onHandMap(
  supabase: ReturnType<typeof import("@/lib/supabase/server").createClient>,
  businessId: string,
  itemIds: string[]
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (!itemIds.length) return map;
  const { data, error } = await supabase
    .from("as_inventory_batches")
    .select("item_id, remaining_qty")
    .eq("business_id", businessId)
    .in("item_id", itemIds);
  if (error) throw error;
  for (const b of data ?? []) {
    const id = b.item_id as string;
    map.set(id, (map.get(id) ?? 0) + Number(b.remaining_qty));
  }
  return map;
}

/**
 * GET /api/trader/items?biz=
 *   default → items with on_hand
 *   ?mode=low → only items where on_hand <= reorder_level
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);
    const mode = req.nextUrl.searchParams.get("mode");
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

    let query = ctx.supabase
      .from("as_inventory_items")
      .select(
        "id, name, sku, unit, reorder_level, selling_price_kobo, supplier_id, expiry_date, is_active, created_at"
      )
      .eq("business_id", businessId)
      .order("name");
    if (q) query = query.ilike("name", `%${q}%`);

    const { data: items, error } = await query;
    if (error) throw error;

    const ids = (items ?? []).map((i) => i.id as string);
    const onHand = await onHandMap(ctx.supabase, businessId, ids);

    let out = (items ?? []).map((i) => ({
      ...i,
      on_hand: onHand.get(i.id as string) ?? 0,
    }));

    if (mode === "low") {
      out = out.filter(
        (i) => i.is_active && i.on_hand <= Number(i.reorder_level ?? 0)
      );
    }
    return NextResponse.json({ items: out });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** POST /api/trader/items?biz= { name, sku, unit, reorder_level, selling_price (naira), supplier_id, expiry_date } */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, WRITE_ROLES);

    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const sku = String(body.sku ?? "").trim();
    const unit = String(body.unit ?? "item").trim() || "item";
    if (!name) throw new Error("Item name is required");
    if (!sku) throw new Error("SKU is required");
    if (name.length > 200 || sku.length > 80) throw new Error("Name or SKU too long");

    const reorderLevel = Number(body.reorder_level ?? 0);
    if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
      throw new Error("Reorder level must be a non-negative number");
    }
    const sellingPriceKobo = nairaToKobo(body.selling_price ?? 0);

    const supplierId = body.supplier_id ? String(body.supplier_id) : null;
    if (supplierId) {
      const { data: sup } = await ctx.supabase
        .from("as_suppliers")
        .select("id")
        .eq("id", supplierId)
        .eq("business_id", businessId)
        .single();
      if (!sup) throw new Error("Supplier not found in this business");
    }

    const expiryDate = body.expiry_date ? String(body.expiry_date) : null;

    const { data, error } = await ctx.supabase
      .from("as_inventory_items")
      .insert({
        business_id: businessId,
        name,
        sku,
        unit,
        reorder_level: reorderLevel,
        selling_price_kobo: sellingPriceKobo,
        supplier_id: supplierId,
        expiry_date: expiryDate,
        is_active: true,
      })
      .select("id")
      .single();
    if (error) {
      if (error.code === "23505") throw new Error("An item with this SKU already exists");
      throw new Error(error.message);
    }
    return NextResponse.json({ item: { ...data, on_hand: 0 } }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
