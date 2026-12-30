import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FeedCard, { type FeedPost } from "../FeedCard";
import CommentSection, { type CommentNode } from "./CommentSection";
import ReportButton from "./ReportButton";
import { card } from "../styles";

export const metadata = { title: "Post — AgriSphere Community" };

type Row = {
  id: string;
  type: string;
  body: string;
  image_url: string | null;
  location: string | null;
  created_at: string;
  author:
    | {
        id: string;
        full_name: string;
        role: string;
        avatar_url: string | null;
        location: string | null;
      }
    | null;
};

/** /community/[id] — post detail with like, comments + replies, and report. */
export default async function PostDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="page">
        <div className={`${card} p-8 text-center`}>
          <p className="text-3xl">🔒</p>
          <p className="mt-2 font-extrabold text-neutral-900">Sign in required</p>
          <p className="mt-1 text-sm text-neutral-500">
            Sign in to view community posts.
          </p>
        </div>
      </div>
    );
  }

  const { data } = await supabase
    .from("as_posts")
    .select(
      "id, type, body, image_url, location, created_at, author:as_profiles(id, full_name, role, avatar_url, location)"
    )
    .eq("id", params.id)
    .maybeSingle();
  if (!data) notFound();

  const post = data as unknown as Row;
  const rawAuthor = post.author as Row["author"] | Row["author"][] | null;
  const author = Array.isArray(rawAuthor) ? rawAuthor[0] : rawAuthor;

  const [
    { count: likeCount },
    { count: commentCount },
    { data: myLike },
    { data: myFollow },
  ] = await Promise.all([
    supabase
      .from("as_post_likes")
      .select("post_id", { count: "exact", head: true })
      .eq("post_id", post.id),
    supabase
      .from("as_comments")
      .select("id", { count: "exact", head: true })
      .eq("post_id", post.id),
    supabase
      .from("as_post_likes")
      .select("post_id")
      .eq("post_id", post.id)
      .eq("user_id", user.id)
      .maybeSingle(),
    author?.id
      ? supabase
          .from("as_follows")
          .select("following_id")
          .eq("follower_id", user.id)
          .eq("following_id", author.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const feedPost: FeedPost = {
    id: post.id,
    type: post.type,
    body: post.body,
    image_url: post.image_url,
    location: post.location,
    created_at: post.created_at,
    author: {
      id: author?.id ?? "",
      full_name: author?.full_name ?? "Unknown",
      role: author?.role ?? "buyer",
      avatar_url: author?.avatar_url ?? null,
      location: author?.location ?? null,
    },
    like_count: likeCount ?? 0,
    comment_count: commentCount ?? 0,
    liked_by_me: Boolean(myLike),
    followed: Boolean(myFollow),
  };

  // Comments with one level of replies nested (same shape as GET /api/posts/[id]/comments).
  const { data: commentRows } = await supabase
    .from("as_comments")
    .select(
      "id, post_id, parent_id, body, created_at, author:as_profiles(id, full_name, role, avatar_url, location)"
    )
    .eq("post_id", post.id)
    .order("created_at", { ascending: true });

  const byId = new Map<string, CommentNode>();
  for (const c of commentRows ?? []) {
    const row = c as unknown as Omit<CommentNode, "replies"> & {
      author:
        | CommentNode["author"]
        | CommentNode["author"][]
        | null;
    };
    const raw = row.author;
    byId.set(row.id, {
      ...row,
      author: Array.isArray(raw) ? raw[0] : raw,
      replies: [],
    });
  }
  const initialComments: CommentNode[] = [];
  for (const c of commentRows ?? []) {
    const node = byId.get((c as { id: string }).id)!;
    const parentId = (c as { parent_id: string | null }).parent_id;
    if (parentId && byId.has(parentId)) {
      byId.get(parentId)!.replies.push(node);
    } else {
      initialComments.push(node);
    }
  }

  return (
    <div className="page space-y-4">
      <Link
        href="/community"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-500 transition hover:text-green-700"
      >
        ← Back to community
      </Link>

      <FeedCard post={feedPost} userId={user.id} linkComments={false} />

      <div className="flex justify-end">
        <ReportButton postId={post.id} />
      </div>

      <CommentSection
        postId={post.id}
        userId={user.id}
        initialComments={initialComments}
      />
    </div>
  );
}
