import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm, parseText, parseEnum } from "../../_lib";

const EQUIPMENT_STATUSES = ["working", "maintenance", "broken"] as const;
const EQUIPMENT_SELECT = "id, farm_id, name, status";

/**
 * GET /api/farms/[id]/equipment — equipment list.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { data, error } = await ctx.supabase
      .from("as_equipment")
      .select(EQUIPMENT_SELECT)
      .eq("farm_id", farm.id)
      .order("name");
    if (error) throw error;

    return NextResponse.json({ equipment: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/equipment — add equipment.
 * Body: { name (required), status? ("working" | "maintenance" | "broken") }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const name = parseText(body.name, "Equipment name", { required: true, max: 120 });
    const status = parseEnum(body.status, EQUIPMENT_STATUSES, "Status") ?? "working";

    const { data, error } = await ctx.supabase
      .from("as_equipment")
      .insert({ farm_id: farm.id, name, status })
      .select(EQUIPMENT_SELECT)
      .single();
    if (error) throw error;

    return NextResponse.json({ equipment: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
