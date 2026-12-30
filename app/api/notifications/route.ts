import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * GET /api/notifications — the signed-in user's notifications, newest first.
 * PATCH /api/notifications — mark as read.
 *   Body: { all: true } → mark every own notification read
 *         { ids: [uuid, ...] } → mark only the given own rows read
 * Rows are always scoped to the caller's own user_id (RLS + explicit filter).
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    const { data, error } = await ctx.supabase
      .from("as_notifications")
      .select("id, type, title, body, link, is_read, created_at")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    const unread = (data ?? []).filter((n) => !n.is_read).length;
    return NextResponse.json({ items: data ?? [], unread });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = (await req.json()) as Record<string, unknown>;

    let query = ctx.supabase
      .from("as_notifications")
      .update({ is_read: true })
      .eq("user_id", ctx.userId)
      .eq("is_read", false);

    if (Array.isArray(body.ids)) {
      const ids = body.ids
        .filter((v): v is string => typeof v === "string")
        .filter((s) => /^[0-9a-f-]{36}$/i.test(s))
        .slice(0, 200);
      if (ids.length === 0) {
        return NextResponse.json({ updated: 0 });
      }
      query = query.in("id", ids);
    } else if (body.all !== true) {
      return NextResponse.json(
        { error: "Provide { all: true } or { ids: [...] }" },
        { status: 400 }
      );
    }

    const { data, error } = await query.select("id");
    if (error) throw error;

    return NextResponse.json({ updated: data?.length ?? 0 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
