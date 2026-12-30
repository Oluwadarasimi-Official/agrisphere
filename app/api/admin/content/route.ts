import { NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";

/** GET /api/admin/content — all services for moderation (admin only). */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const { data: services, error } = await ctx.supabase
      .from("as_services")
      .select(
        "id, title, category, is_active, created_at, provider:as_profiles!as_services_provider_id_fkey(full_name)"
      )
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json({ services: services ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}
