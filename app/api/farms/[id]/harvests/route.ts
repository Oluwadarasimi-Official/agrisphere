import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import {
  getOwnedFarm,
  getFarmChild,
  parseText,
  parseDate,
  parseNumber,
  parseMoney,
} from "../../_lib";

const HARVEST_SELECT = "id, farm_id, crop, harvest_date, quantity, unit, revenue_kobo";

/**
 * GET /api/farms/[id]/harvests — harvests, newest first.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { data, error } = await ctx.supabase
      .from("as_harvests")
      .select(HARVEST_SELECT)
      .eq("farm_id", farm.id)
      .order("harvest_date", { ascending: false })
      .limit(200);
    if (error) throw error;

    return NextResponse.json({ harvests: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/harvests — log a harvest.
 * Body: { crop (required), harvest_date?, quantity (required), unit?, revenue_naira? (converted server-side) }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const crop = parseText(body.crop, "Crop", { required: true, max: 120 });
    const harvest_date =
      parseDate(body.harvest_date, "Harvest date") ??
      new Date().toISOString().slice(0, 10);
    const quantity = parseNumber(body.quantity, "Quantity", { required: true, min: 0 });
    if (quantity === 0) throw new Error("Quantity must be greater than zero");
    const unit = parseText(body.unit, "Unit", { max: 24 }) ?? "kg";
    const revenue_kobo = parseMoney(body, "revenue_naira", "revenue_kobo") ?? 0;

    const { data, error } = await ctx.supabase
      .from("as_harvests")
      .insert({
        farm_id: farm.id,
        crop,
        harvest_date,
        quantity,
        unit,
        revenue_kobo,
      })
      .select(HARVEST_SELECT)
      .single();
    if (error) throw error;

    return NextResponse.json({ harvest: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/harvests?id=<harvestId> — delete a harvest record.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const harvestId = req.nextUrl.searchParams.get("id") ?? "";
    const harvest = await getFarmChild(ctx, "as_harvests", harvestId, farm.id, "Harvest");

    const { error } = await ctx.supabase
      .from("as_harvests")
      .delete()
      .eq("id", harvest.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
