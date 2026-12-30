import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { parseText, parseNumber } from "./_lib";

const ACTIVE_CROP_STATUSES = new Set(["planted", "growing"]);

/**
 * GET /api/farms — the signed-in user's farms, with field + active-crop counts.
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    const { data, error } = await ctx.supabase
      .from("as_farms")
      .select(
        "id, name, location, size_hectares, created_at, as_fields(id), as_crop_plans(id, status)"
      )
      .eq("owner_id", ctx.userId)
      .order("created_at", { ascending: false });
    if (error) throw error;

    const farms = (data ?? []).map((f) => {
      const fields = (f.as_fields ?? []) as { id: string }[];
      const plans = (f.as_crop_plans ?? []) as { id: string; status: string }[];
      return {
        id: f.id,
        name: f.name,
        location: f.location,
        size_hectares: f.size_hectares,
        created_at: f.created_at,
        field_count: fields.length,
        active_crop_count: plans.filter((p) =>
          ACTIVE_CROP_STATUSES.has(p.status)
        ).length,
      };
    });

    return NextResponse.json({ farms });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms — create a farm.
 * Body: { name (required), location?, size_hectares? (number, hectares) }
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = (await req.json()) as Record<string, unknown>;

    const name = parseText(body.name, "Farm name", { required: true, max: 120 });
    const location = parseText(body.location, "Location", { max: 200 });
    const size_hectares = parseNumber(body.size_hectares, "Size (hectares)");

    const { data, error } = await ctx.supabase
      .from("as_farms")
      .insert({
        owner_id: ctx.userId,
        name,
        location: location ?? null,
        size_hectares: size_hectares ?? null,
      })
      .select("id, name, location, size_hectares, created_at")
      .single();
    if (error) throw error;

    return NextResponse.json({ farm: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
