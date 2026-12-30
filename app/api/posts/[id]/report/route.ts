import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

const REASONS = [
  "Spam",
  "Scam or fraud",
  "Harassment or hate",
  "Misinformation",
  "Inappropriate content",
  "Other",
];

/**
 * POST /api/posts/[id]/report — { reason } → records a report for admin review.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const postId = params.id;

    const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const reason = String(payload.reason || "").trim();
    if (!REASONS.includes(reason)) {
      return NextResponse.json(
        { error: "Please choose a valid reason", reasons: REASONS },
        { status: 400 }
      );
    }

    const { data: post } = await ctx.supabase
      .from("as_posts")
      .select("id")
      .eq("id", postId)
      .maybeSingle();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const { error } = await ctx.supabase.from("as_post_reports").insert({
      post_id: postId,
      reporter_id: ctx.userId,
      reason,
    });
    if (error) throw error;

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
