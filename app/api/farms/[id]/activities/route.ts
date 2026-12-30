import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import {
  getOwnedFarm,
  getFarmChild,
  parseText,
  parseDate,
  parseEnum,
  parseMoney,
} from "../../_lib";

const ACTIVITY_TYPES = [
  "irrigation",
  "fertilizer",
  "pest_control",
  "planting",
  "harvest",
  "other",
] as const;
const ACTIVITY_SELECT = "id, farm_id, type, activity_date, details, cost_kobo";

/**
 * GET /api/farms/[id]/activities — activity history, newest first.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { data, error } = await ctx.supabase
      .from("as_farm_activities")
      .select(ACTIVITY_SELECT)
      .eq("farm_id", farm.id)
      .order("activity_date", { ascending: false })
      .limit(200);
    if (error) throw error;

    return NextResponse.json({ activities: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/activities — log an activity.
 * Body: { type (required), activity_date?, details?, cost_naira? (converted server-side) }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const type = parseEnum(body.type, ACTIVITY_TYPES, "Activity type", { required: true });
    const activity_date =
      parseDate(body.activity_date, "Activity date") ??
      new Date().toISOString().slice(0, 10);
    const details = parseText(body.details, "Details", { max: 1000 });
    const cost_kobo = parseMoney(body, "cost_naira", "cost_kobo") ?? 0;

    const { data, error } = await ctx.supabase
      .from("as_farm_activities")
      .insert({
        farm_id: farm.id,
        type,
        activity_date,
        details: details ?? null,
        cost_kobo,
      })
      .select(ACTIVITY_SELECT)
      .single();
    if (error) throw error;

    return NextResponse.json({ activity: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/activities?id=<activityId> — delete an activity log.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const activityId = req.nextUrl.searchParams.get("id") ?? "";
    const activity = await getFarmChild(
      ctx,
      "as_farm_activities",
      activityId,
      farm.id,
      "Activity"
    );

    const { error } = await ctx.supabase
      .from("as_farm_activities")
      .delete()
      .eq("id", activity.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
