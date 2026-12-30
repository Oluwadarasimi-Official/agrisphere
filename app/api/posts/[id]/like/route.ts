import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * POST /api/posts/[id]/like — toggle the signed-in user's like.
 * Returns { liked, count }.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const postId = params.id;

    const { data: post } = await ctx.supabase
      .from("as_posts")
      .select("id")
      .eq("id", postId)
      .maybeSingle();
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const { data: existing } = await ctx.supabase
      .from("as_post_likes")
      .select("post_id")
      .eq("post_id", postId)
      .eq("user_id", ctx.userId)
      .maybeSingle();

    let liked: boolean;
    if (existing) {
      const { error } = await ctx.supabase
        .from("as_post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", ctx.userId);
      if (error) throw error;
      liked = false;
    } else {
      const { error } = await ctx.supabase
        .from("as_post_likes")
        .insert({ post_id: postId, user_id: ctx.userId });
      if (error) throw error;
      liked = true;
    }

    const { count } = await ctx.supabase
      .from("as_post_likes")
      .select("post_id", { count: "exact", head: true })
      .eq("post_id", postId);

    return NextResponse.json({ liked, count: count ?? 0 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
