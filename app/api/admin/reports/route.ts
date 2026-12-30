import { NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";

/** GET /api/admin/reports?status=open — report moderation queue with post preview. */
export async function GET(req: Request) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const status = new URL(req.url).searchParams.get("status") ?? "open";
    if (!["open", "reviewed", "removed"].includes(status)) {
      throw new Error("Invalid status filter");
    }
    const { data, error } = await ctx.supabase
      .from("as_post_reports")
      .select(
        "id, post_id, reason, status, created_at, reporter:as_profiles!as_post_reports_reporter_id_fkey(full_name), post:as_posts!as_post_reports_post_id_fkey(id, body, type, author_id, created_at, author:as_profiles!as_posts_author_id_fkey(full_name))"
      )
      .eq("status", status)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ reports: data ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}
