import { NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";

/** GET /api/admin/audit — platform audit log, newest first (admin only). */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const { data, error } = await ctx.supabase
      .from("as_audit_log")
      .select(
        "id, action, entity_type, entity_id, details, created_at, actor:as_profiles!as_audit_log_actor_id_fkey(full_name)"
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return NextResponse.json({ entries: data ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}
