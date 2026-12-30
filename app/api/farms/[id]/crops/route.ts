import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import {
  getOwnedFarm,
  assertFieldBelongsToFarm,
  parseText,
  parseDate,
  parseEnum,
} from "../../_lib";

const CROP_STATUSES = ["planned", "planted", "growing", "harvested", "failed"] as const;
const CROP_SELECT =
  "id, farm_id, field_id, crop, variety, planting_date, expected_harvest_date, status";

/**
 * GET /api/farms/[id]/crops — list crop plans with field names.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const [{ data: crops, error: cropErr }, { data: fields, error: fieldErr }] =
      await Promise.all([
        ctx.supabase
          .from("as_crop_plans")
          .select(CROP_SELECT)
          .eq("farm_id", farm.id)
          .order("planting_date", { ascending: false, nullsFirst: false }),
        ctx.supabase
          .from("as_fields")
          .select("id, name")
          .eq("farm_id", farm.id)
          .order("name"),
      ]);
    if (cropErr) throw cropErr;
    if (fieldErr) throw fieldErr;

    const fieldNames = new Map(
      ((fields ?? []) as { id: string; name: string }[]).map((f) => [f.id, f.name])
    );
    const items = ((crops ?? []) as Record<string, unknown>[]).map((c) => ({
      ...c,
      field_name: c.field_id ? fieldNames.get(c.field_id as string) ?? null : null,
    }));

    return NextResponse.json({ crops: items, fields: fields ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/crops — add a crop plan.
 * Body: { crop (required), variety?, field_id?, planting_date?, expected_harvest_date?, status? }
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
    const variety = parseText(body.variety, "Variety", { max: 120 });
    const planting_date = parseDate(body.planting_date, "Planting date");
    const expected_harvest_date = parseDate(body.expected_harvest_date, "Expected harvest date");
    const status = parseEnum(body.status, CROP_STATUSES, "Status") ?? "planned";

    let field_id: string | null = null;
    if (body.field_id !== undefined && body.field_id !== null && body.field_id !== "") {
      const fid = String(body.field_id);
      await assertFieldBelongsToFarm(ctx, fid, farm.id);
      field_id = fid;
    }

    const { data, error } = await ctx.supabase
      .from("as_crop_plans")
      .insert({
        farm_id: farm.id,
        field_id,
        crop,
        variety: variety ?? null,
        planting_date: planting_date ?? null,
        expected_harvest_date: expected_harvest_date ?? null,
        status,
      })
      .select(CROP_SELECT)
      .single();
    if (error) throw error;

    return NextResponse.json({ crop: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
