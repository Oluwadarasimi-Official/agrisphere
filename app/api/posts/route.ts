import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";

const PAGE_SIZE = 15;
const TABS = ["foryou", "following", "farmers", "questions"] as const;
const POST_TYPES = ["post", "tip", "question", "showcase", "announcement"] as const;

type Tab = (typeof TABS)[number];

/**
 * GET /api/posts?tab=foryou|following|farmers|questions&page=1
 * Paginated feed (15/page) with author profile, like/comment counts,
 * liked-by-me and follow state for the signed-in user.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const { searchParams } = new URL(req.url);
    const tab = (searchParams.get("tab") || "foryou") as Tab;
    if (!TABS.includes(tab)) {
      return NextResponse.json({ error: "Invalid tab" }, { status: 400 });
    }
    const page = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1)
    );
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    // NOTE: `!inner` only on the farmers tab so postgrest filters by author role.
    let q = ctx.supabase
      .from("as_posts")
      .select(
        `id, type, body, image_url, location, created_at, ` +
          `author:as_profiles${tab === "farmers" ? "!inner" : ""}(id, full_name, role, avatar_url, location)`
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (tab === "questions") q = q.eq("type", "question");
    if (tab === "farmers") q = q.eq("author.role", "farmer");
    if (tab === "following") {
      const { data: follows } = await ctx.supabase
        .from("as_follows")
        .select("following_id")
        .eq("follower_id", ctx.userId);
      const ids = (follows ?? []).map((f) => f.following_id as string);
      if (ids.length === 0) return NextResponse.json({ posts: [], hasMore: false });
      q = q.in("author_id", ids);
    }

    const { data: posts, error } = await q;
    if (error) throw error;
    interface FeedRow {
      id: string;
      type: string;
      body: string;
      image_url: string | null;
      location: string | null;
      created_at: string;
      author: unknown;
    }
    const list = ((posts ?? []) as unknown as FeedRow[]);
    if (list.length === 0) return NextResponse.json({ posts: [], hasMore: false });

    const postIds = list.map((p) => p.id);
    const authorIds = Array.from(
      new Set(
        list
          .map((p) => {
            const a = p.author as { id?: string } | { id?: string }[] | null;
            const one = Array.isArray(a) ? a[0] : a;
            return one?.id;
          })
          .filter((id): id is string => Boolean(id))
      )
    );

    const [likeCounts, commentCounts, myLikes, myFollows] = await Promise.all([
      Promise.all(
        postIds.map(async (id) => {
          const { count } = await ctx.supabase
            .from("as_post_likes")
            .select("post_id", { count: "exact", head: true })
            .eq("post_id", id);
          return { id, count: count ?? 0 };
        })
      ),
      Promise.all(
        postIds.map(async (id) => {
          const { count } = await ctx.supabase
            .from("as_comments")
            .select("id", { count: "exact", head: true })
            .eq("post_id", id);
          return { id, count: count ?? 0 };
        })
      ),
      ctx.supabase
        .from("as_post_likes")
        .select("post_id")
        .eq("user_id", ctx.userId)
        .in("post_id", postIds),
      authorIds.length
        ? ctx.supabase
            .from("as_follows")
            .select("following_id")
            .eq("follower_id", ctx.userId)
            .in("following_id", authorIds)
        : Promise.resolve({ data: [] as { following_id: string }[] }),
    ]);

    const likeCountMap = new Map(likeCounts.map((r) => [r.id, r.count]));
    const commentCountMap = new Map(commentCounts.map((r) => [r.id, r.count]));
    const likedSet = new Set((myLikes.data ?? []).map((r) => r.post_id as string));
    const followedSet = new Set(
      (myFollows.data ?? []).map((r) => r.following_id as string)
    );

    const enriched = list.map((p) => {
      const raw = p.author as
        | { id?: string; full_name?: string; role?: string; avatar_url?: string | null; location?: string | null }
        | { id?: string; full_name?: string; role?: string; avatar_url?: string | null; location?: string | null }[]
        | null;
      const author = Array.isArray(raw) ? raw[0] : raw;
      return {
        id: p.id as string,
        type: p.type as string,
        body: p.body as string,
        image_url: (p.image_url as string | null) ?? null,
        location: (p.location as string | null) ?? null,
        created_at: p.created_at as string,
        author: {
          id: author?.id ?? "",
          full_name: author?.full_name ?? "Unknown",
          role: author?.role ?? "buyer",
          avatar_url: author?.avatar_url ?? null,
          location: author?.location ?? null,
        },
        like_count: likeCountMap.get(p.id as string) ?? 0,
        comment_count: commentCountMap.get(p.id as string) ?? 0,
        liked_by_me: likedSet.has(p.id as string),
        followed: followedSet.has(author?.id ?? ""),
      };
    });

    return NextResponse.json({ posts: enriched, hasMore: list.length === PAGE_SIZE });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/posts — create a community post.
 * Body: { type, body, imageUrl?, location? }. Author is the signed-in user.
 * `announcement` type is admin-only.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const payload = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const type = String(payload.type || "post");
    const body = String(payload.body || "").trim();
    const imageUrl = payload.imageUrl ? String(payload.imageUrl).trim() : null;
    const location = payload.location ? String(payload.location).trim() : null;

    if (!POST_TYPES.includes(type as (typeof POST_TYPES)[number])) {
      return NextResponse.json({ error: "Invalid post type" }, { status: 400 });
    }
    if (type === "announcement") requireRole(ctx, ["admin"]);
    if (!body) {
      return NextResponse.json({ error: "Write something first" }, { status: 400 });
    }
    if (body.length > 2000) {
      return NextResponse.json(
        { error: "Post is too long (max 2000 characters)" },
        { status: 400 }
      );
    }
    if (imageUrl && !/^https?:\/\/.+/i.test(imageUrl)) {
      return NextResponse.json(
        { error: "Image URL must start with http:// or https://" },
        { status: 400 }
      );
    }
    if (location && location.length > 120) {
      return NextResponse.json({ error: "Location is too long" }, { status: 400 });
    }

    const { data, error } = await ctx.supabase
      .from("as_posts")
      .insert({
        author_id: ctx.userId,
        type,
        body,
        image_url: imageUrl || null,
        location: location || null,
      })
      .select("id, type, body, image_url, location, created_at")
      .single();
    if (error) throw error;

    const { data: author } = await ctx.supabase
      .from("as_profiles")
      .select("id, full_name, role, avatar_url, location")
      .eq("id", ctx.userId)
      .single();

    return NextResponse.json(
      {
        post: {
          ...data,
          author: author ?? {
            id: ctx.userId,
            full_name: ctx.profile.full_name,
            role: ctx.profile.role,
            avatar_url: null,
            location: null,
          },
          like_count: 0,
          comment_count: 0,
          liked_by_me: false,
          followed: true, // own post — hides the follow button
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
