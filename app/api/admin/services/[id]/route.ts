import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/admin-audit";

/** PATCH /api/admin/services/:id { is_active } — activate/deactivate a service. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const body = await req.json();
    if (typeof body.is_active !== "boolean") {
      throw new Error("is_active must be true or false");
    }

    const service = createServiceClient();
    const { data: svc, error: findErr } = await service
      .from("as_services")
      .select("id, title")
      .eq("id", params.id)
      .single();
    if (findErr || !svc) throw new Error("Service not found");

    const { error } = await service
      .from("as_services")
      .update({ is_active: body.is_active })
      .eq("id", params.id);
    if (error) throw error;

    await writeAudit(ctx.supabase, {
      actorId: ctx.userId,
      action: body.is_active ? "service.activated" : "service.deactivated",
      entityType: "service",
      entityId: params.id,
      details: { title: svc.title, is_active: body.is_active },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
