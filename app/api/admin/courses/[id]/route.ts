import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/admin-audit";

/** PATCH /api/admin/courses/:id { is_published } — publish/unpublish a course. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const body = await req.json();
    if (typeof body.is_published !== "boolean") {
      throw new Error("is_published must be true or false");
    }

    const service = createServiceClient();
    const { data: course, error: findErr } = await service
      .from("as_courses")
      .select("id, title")
      .eq("id", params.id)
      .single();
    if (findErr || !course) throw new Error("Course not found");

    const { error } = await service
      .from("as_courses")
      .update({ is_published: body.is_published })
      .eq("id", params.id);
    if (error) throw error;

    await writeAudit(ctx.supabase, {
      actorId: ctx.userId,
      action: body.is_published ? "course.published" : "course.unpublished",
      entityType: "course",
      entityId: params.id,
      details: { title: course.title, is_published: body.is_published },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
