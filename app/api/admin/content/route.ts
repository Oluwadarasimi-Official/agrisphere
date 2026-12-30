import { NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";

/** GET /api/admin/content — all courses + all services for moderation (admin only). */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const [{ data: courses, error: cErr }, { data: services, error: sErr }] =
      await Promise.all([
        ctx.supabase
          .from("as_courses")
          .select("id, title, category, level, is_published, created_at")
          .order("created_at", { ascending: false }),
        ctx.supabase
          .from("as_services")
          .select(
            "id, title, category, is_active, created_at, provider:as_profiles!as_services_provider_id_fkey(full_name)"
          )
          .order("created_at", { ascending: false }),
      ]);
    if (cErr) throw cErr;
    if (sErr) throw sErr;
    return NextResponse.json({ courses: courses ?? [], services: services ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}
