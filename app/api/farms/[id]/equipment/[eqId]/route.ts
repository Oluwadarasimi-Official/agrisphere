import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm, getFarmChild, parseText, parseEnum } from "../../../_lib";

const EQUIPMENT_STATUSES = ["working", "maintenance", "broken"] as const;

/**
 * PATCH /api/farms/[id]/equipment/[eqId] — update equipment name / status.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; eqId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const item = await getFarmChild(ctx, "as_equipment", params.eqId, farm.id, "Equipment");
    const body = (await req.json()) as Record<string, unknown>;

    const updates: Record<string, unknown> = {};
    const name = parseText(body.name, "Equipment name", { max: 120 });
    if (name !== undefined) updates.name = name;
    const status = parseEnum(body.status, EQUIPMENT_STATUSES, "Status");
    if (status !== undefined) updates.status = status;
    if (Object.keys(updates).length === 0) {
      throw new Error("Nothing to update");
    }

    const { error } = await ctx.supabase
      .from("as_equipment")
      .update(updates)
      .eq("id", item.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/equipment/[eqId] — remove equipment.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; eqId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const item = await getFarmChild(ctx, "as_equipment", params.eqId, farm.id, "Equipment");

    const { error } = await ctx.supabase
      .from("as_equipment")
      .delete()
      .eq("id", item.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
