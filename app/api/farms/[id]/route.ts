import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm, parseText, parseNumber } from "../_lib";

/**
 * GET /api/farms/[id] — one farm with summary counts.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const [{ count: fieldCount }, { count: cropCount }] = await Promise.all([
      ctx.supabase
        .from("as_fields")
        .select("id", { count: "exact", head: true })
        .eq("farm_id", farm.id),
      ctx.supabase
        .from("as_crop_plans")
        .select("id", { count: "exact", head: true })
        .eq("farm_id", farm.id),
    ]);

    return NextResponse.json({
      farm: { ...farm, field_count: fieldCount ?? 0, crop_count: cropCount ?? 0 },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/farms/[id] — update name / location / size_hectares.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    const name = parseText(body.name, "Farm name", { max: 120 });
    if (name !== undefined) updates.name = name;
    if (body.location !== undefined) {
      updates.location = parseText(body.location, "Location", { max: 200 }) ?? null;
    }
    if (body.size_hectares !== undefined) {
      updates.size_hectares = parseNumber(body.size_hectares, "Size (hectares)") ?? null;
    }
    if (Object.keys(updates).length === 0) {
      throw new Error("Nothing to update");
    }

    const { error } = await ctx.supabase
      .from("as_farms")
      .update(updates)
      .eq("id", farm.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id] — delete the farm (fields, crops, tasks, … cascade).
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { error } = await ctx.supabase
      .from("as_farms")
      .delete()
      .eq("id", farm.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
