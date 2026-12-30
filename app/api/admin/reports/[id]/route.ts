import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/admin-audit";

/**
 * PATCH /api/admin/reports/:id { action: "dismiss" | "remove" }
 * - dismiss: report → reviewed (post stays up)
 * - remove: report → removed AND the offending post is deleted
 * Everything is written to as_audit_log.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const body = await req.json();
    const action = String(body.action ?? "");
    if (!["dismiss", "remove"].includes(action)) {
      throw new Error("action must be dismiss or remove");
    }

    const service = createServiceClient();
    const { data: report, error: findErr } = await service
      .from("as_post_reports")
      .select(
        "id, post_id, reason, status, post:as_posts!as_post_reports_post_id_fkey(id, body)"
      )
      .eq("id", params.id)
      .single();
    if (findErr || !report) throw new Error("Report not found");
    if (report.status !== "open") throw new Error("Report already handled");

    const postPreview =
      ((report.post as unknown as { body?: string } | null)?.body ?? "").slice(0, 120);

    if (action === "dismiss") {
      const { error } = await service
        .from("as_post_reports")
        .update({ status: "reviewed" })
        .eq("id", params.id);
      if (error) throw error;
      await writeAudit(ctx.supabase, {
        actorId: ctx.userId,
        action: "report.dismissed",
        entityType: "post_report",
        entityId: params.id,
        details: { post_id: report.post_id, reason: report.reason },
      });
    } else {
      // remove: delete the post (cascade deletes the report row), audit first.
      await writeAudit(ctx.supabase, {
        actorId: ctx.userId,
        action: "post.removed",
        entityType: "post",
        entityId: report.post_id,
        details: {
          report_id: params.id,
          reason: report.reason,
          post_preview: postPreview,
        },
      });
      const { error } = await service
        .from("as_posts")
        .delete()
        .eq("id", report.post_id);
      if (error) throw error;
    }

    return NextResponse.json({ ok: true, action });
  } catch (e) {
    return toErrorResponse(e);
  }
}
