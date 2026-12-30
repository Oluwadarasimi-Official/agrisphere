import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm, getFarmChild, parseText, parseNumber } from "../../../_lib";

/**
 * PATCH /api/farms/[id]/fields/[fieldId] — update a field.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; fieldId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const field = await getFarmChild(ctx, "as_fields", params.fieldId, farm.id, "Field");
    const body = (await req.json()) as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    const name = parseText(body.name, "Field name", { max: 120 });
    if (name !== undefined) updates.name = name;
    if (body.size_hectares !== undefined) {
      updates.size_hectares = parseNumber(body.size_hectares, "Field size (hectares)") ?? null;
    }
    if (body.soil_type !== undefined) {
      updates.soil_type = parseText(body.soil_type, "Soil type", { max: 120 }) ?? null;
    }
    if (Object.keys(updates).length === 0) {
      throw new Error("Nothing to update");
    }

    const { error } = await ctx.supabase
      .from("as_fields")
      .update(updates)
      .eq("id", field.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/fields/[fieldId] — delete a field.
 * Crop plans referencing it keep their history (field_id set to null).
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; fieldId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const field = await getFarmChild(ctx, "as_fields", params.fieldId, farm.id, "Field");

    const { error } = await ctx.supabase
      .from("as_fields")
      .delete()
      .eq("id", field.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
