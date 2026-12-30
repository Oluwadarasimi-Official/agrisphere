import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm, parseText, parseNumber } from "../../_lib";

const FIELD_SELECT = "id, farm_id, name, size_hectares, soil_type";

/**
 * GET /api/farms/[id]/fields — list fields.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { data, error } = await ctx.supabase
      .from("as_fields")
      .select(FIELD_SELECT)
      .eq("farm_id", farm.id)
      .order("name");
    if (error) throw error;

    return NextResponse.json({ fields: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/fields — add a field.
 * Body: { name (required), size_hectares?, soil_type? }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const name = parseText(body.name, "Field name", { required: true, max: 120 });
    const size_hectares = parseNumber(body.size_hectares, "Field size (hectares)");
    const soil_type = parseText(body.soil_type, "Soil type", { max: 120 });

    const { data, error } = await ctx.supabase
      .from("as_fields")
      .insert({
        farm_id: farm.id,
        name,
        size_hectares: size_hectares ?? null,
        soil_type: soil_type ?? null,
      })
      .select(FIELD_SELECT)
      .single();
    if (error) throw error;

    return NextResponse.json({ field: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
