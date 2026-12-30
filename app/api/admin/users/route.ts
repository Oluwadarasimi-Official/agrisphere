import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/admin-audit";
import type { Role } from "@/lib/types";

const VALID_ROLES: Role[] = ["farmer", "trader", "buyer", "technician", "admin"];

/** GET /api/admin/users — user list (admin only). */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const { data, error } = await ctx.supabase
      .from("as_profiles")
      .select("id, email, full_name, role, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return NextResponse.json({ users: data ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * PATCH /api/admin/users { userId, role }
 * Changes a user's role. Never allows demoting the last remaining admin.
 */
export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const body = await req.json();
    const userId = String(body.userId ?? "");
    const role = String(body.role ?? "") as Role;
    if (!userId) throw new Error("userId is required");
    if (!VALID_ROLES.includes(role)) throw new Error("Invalid role");

    const service = createServiceClient();
    const { data: target, error: findErr } = await service
      .from("as_profiles")
      .select("id, full_name, role")
      .eq("id", userId)
      .single();
    if (findErr || !target) throw new Error("User not found");
    if (target.role === role) throw new Error("User already has this role");

    // Safety: never demote the last admin.
    if (target.role === "admin" && role !== "admin") {
      const { count, error: countErr } = await service
        .from("as_profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");
      if (countErr) throw countErr;
      if ((count ?? 0) <= 1) {
        throw new Error("You cannot demote the last remaining admin");
      }
      if (userId === ctx.userId) {
        throw new Error("You cannot demote your own admin account");
      }
    }

    const { error: updErr } = await service
      .from("as_profiles")
      .update({ role })
      .eq("id", userId);
    if (updErr) throw updErr;

    await writeAudit(ctx.supabase, {
      actorId: ctx.userId,
      action: "user.role_changed",
      entityType: "profile",
      entityId: userId,
      details: {
        full_name: target.full_name,
        old_role: target.role,
        new_role: role,
      },
    });

    return NextResponse.json({ ok: true, role });
  } catch (e) {
    return toErrorResponse(e);
  }
}
