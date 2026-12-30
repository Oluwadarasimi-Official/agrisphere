import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * GET /api/posts/[id]/comments — comments with one level of replies nested.
 * POST /api/posts/[id]/comments — { body, parentId? } (replies flatten to 1 level).
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const postId = params.id;

    const { data, error } = await ctx.supabase
      .from("as_comments")
      .select(
        "id, post_id, parent_id, body, created_at, author:as_profiles(id, full_name, role, avatar_url)"
      )
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    if (error) throw error;

    const list = data ?? [];
    const byId = new Map<string, Record<string, unknown> & { replies: unknown[] }>();
    for (const c of list) byId.set(c.id as string, { ...c, replies: [] });
    const tops: (Record<string, unknown> & { replies: unknown[] })[] = [];
    for (const c of list) {
      const node = byId.get(c.id as string)!;
      const parentId = c.parent_id as string | null;
      if (parentId && byId.has(parentId)) {
        byId.get(parentId)!.replies.push(node);
      } else {
        tops.push(node);
      }
    }
    return NextResponse.json({ comments: tops });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(
  req: NextRequest,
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

    const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const body = String(payload.body || "").trim();
    if (!body) {
      return NextResponse.json({ error: "Write a comment first" }, { status: 400 });
    }
    if (body.length > 500) {
      return NextResponse.json(
        { error: "Comment is too long (max 500 characters)" },
        { status: 400 }
      );
    }

    let parentId = payload.parentId ? String(payload.parentId) : null;
    if (parentId) {
      const { data: parent } = await ctx.supabase
        .from("as_comments")
        .select("id, post_id, parent_id")
        .eq("id", parentId)
        .maybeSingle();
      if (!parent || (parent.post_id as string) !== postId) {
        return NextResponse.json({ error: "Invalid parent comment" }, { status: 400 });
      }
      // Flatten threading to exactly one level: replies attach to the top-level comment.
      parentId = ((parent.parent_id as string | null) ?? (parent.id as string)) as string;
    }

    const { data, error } = await ctx.supabase
      .from("as_comments")
      .insert({ post_id: postId, author_id: ctx.userId, parent_id: parentId, body })
      .select("id, post_id, parent_id, body, created_at")
      .single();
    if (error) throw error;

    const { data: author } = await ctx.supabase
      .from("as_profiles")
      .select("id, full_name, role, avatar_url")
      .eq("id", ctx.userId)
      .single();

    return NextResponse.json({ comment: { ...data, author, replies: [] } }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
