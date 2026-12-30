import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import {
  getOwnedFarm,
  getFarmChild,
  assertFieldBelongsToFarm,
  parseText,
  parseDate,
  parseEnum,
} from "../../../_lib";

const CROP_STATUSES = ["planned", "planted", "growing", "harvested", "failed"] as const;

/**
 * PATCH /api/farms/[id]/crops/[cropId] — update a crop plan.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; cropId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const crop = await getFarmChild(ctx, "as_crop_plans", params.cropId, farm.id, "Crop plan");
    const body = (await req.json()) as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    const cropName = parseText(body.crop, "Crop", { max: 120 });
    if (cropName !== undefined) updates.crop = cropName;
    if (body.variety !== undefined) {
      updates.variety = parseText(body.variety, "Variety", { max: 120 }) ?? null;
    }
    if (body.field_id !== undefined) {
      if (body.field_id === null || body.field_id === "") {
        updates.field_id = null;
      } else {
        const fid = String(body.field_id);
        await assertFieldBelongsToFarm(ctx, fid, farm.id);
        updates.field_id = fid;
      }
    }
    if (body.planting_date !== undefined) {
      updates.planting_date = parseDate(body.planting_date, "Planting date") ?? null;
    }
    if (body.expected_harvest_date !== undefined) {
      updates.expected_harvest_date =
        parseDate(body.expected_harvest_date, "Expected harvest date") ?? null;
    }
    const status = parseEnum(body.status, CROP_STATUSES, "Status");
    if (status !== undefined) updates.status = status;
    if (Object.keys(updates).length === 0) {
      throw new Error("Nothing to update");
    }

    const { error } = await ctx.supabase
      .from("as_crop_plans")
      .update(updates)
      .eq("id", crop.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/crops/[cropId] — delete a crop plan.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; cropId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const crop = await getFarmChild(ctx, "as_crop_plans", params.cropId, farm.id, "Crop plan");

    const { error } = await ctx.supabase
      .from("as_crop_plans")
      .delete()
      .eq("id", crop.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
