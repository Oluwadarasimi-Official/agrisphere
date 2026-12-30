import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * POST /api/follow — { userId, action: "follow" | "unfollow" }.
 * Returns { following }.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const userId = String(payload.userId || "");
    const action = String(payload.action || "");

    if (!userId || userId === ctx.userId) {
      return NextResponse.json({ error: "Invalid user" }, { status: 400 });
    }
    if (action !== "follow" && action !== "unfollow") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const { data: target } = await ctx.supabase
      .from("as_profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (action === "follow") {
      const { error } = await ctx.supabase
        .from("as_follows")
        .upsert(
          { follower_id: ctx.userId, following_id: userId },
          { onConflict: "follower_id,following_id" }
        );
      if (error) throw error;
    } else {
      const { error } = await ctx.supabase
        .from("as_follows")
        .delete()
        .eq("follower_id", ctx.userId)
        .eq("following_id", userId);
      if (error) throw error;
    }

    return NextResponse.json({ following: action === "follow" });
  } catch (err) {
    return toErrorResponse(err);
  }
}
