"use client";

import { useState } from "react";
import Link from "next/link";
import { timeAgo } from "./time";
import { card } from "./styles";
import { isDemoAuthor, DEMO_BADGE_CLASS } from "@/lib/demo";

export interface Author {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string | null;
  location: string | null;
}

export interface FeedPost {
  id: string;
  type: string;
  body: string;
  image_url: string | null;
  location: string | null;
  created_at: string;
  author: Author;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  followed: boolean;
}

const ROLE_LABEL: Record<string, string> = {
  farmer: "Farmer",
  trader: "Trader",
  buyer: "Buyer",
  technician: "Technician",
  admin: "Admin",
};

export function RoleBadge({ role }: { role: string }) {
  return (
    <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-green-700">
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}

export function initials(name: string): string {
  const parts = (name || "?").trim().split(/\s+/);
  return (parts[0]?.charAt(0) ?? "?").toUpperCase() + (parts[1]?.charAt(0) ?? "").toUpperCase();
}

export function Avatar({
  name,
  url,
  size = "md",
}: {
  name: string;
  url?: string | null;
  size?: "sm" | "md";
}) {
  const cls = size === "sm" ? "h-9 w-9 text-sm" : "h-12 w-12 text-lg";
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} className={`${cls} rounded-2xl object-cover`} />;
  }
  return (
    <span
      className={`${cls} flex shrink-0 items-center justify-center rounded-2xl bg-green-100 font-extrabold text-green-700`}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

const TYPE_LABEL: Record<string, string> = {
  post: "Post",
  tip: "Tip",
  question: "Question",
  showcase: "Showcase",
  announcement: "Announcement",
};

interface Props {
  post: FeedPost;
  userId: string;
  /** On the detail page the comment count doesn't need to link anywhere. */
  linkComments?: boolean;
}

/** A community feed card in the current AgriSphere card style. */
export default function FeedCard({ post, userId, linkComments = true }: Props) {
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [followed, setFollowed] = useState(post.followed);
  const [likeBusy, setLikeBusy] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  const isOwn = post.author.id === userId;
  const [shared, setShared] = useState(false);

  async function share() {
    const url = `${window.location.origin}/community/${post.id}`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: "AgriSphere post",
          text: post.body.slice(0, 120),
          url,
        });
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShared(true);
        setTimeout(() => setShared(false), 2000);
      }
    } catch {
      /* user cancelled or clipboard unavailable */
    }
  }

  async function toggleLike() {
    if (likeBusy) return;
    setLikeBusy(true);
    const next = !liked;
    setLiked(next); // optimistic
    setLikeCount((c) => c + (next ? 1 : -1));
    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setLiked(data.liked);
      setLikeCount(data.count);
    } catch {
      setLiked(!next);
      setLikeCount((c) => c + (next ? -1 : 1));
    } finally {
      setLikeBusy(false);
    }
  }

  async function toggleFollow() {
    if (followBusy || isOwn) return;
    setFollowBusy(true);
    const next = !followed;
    setFollowed(next); // optimistic
    try {
      const res = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: post.author.id,
          action: next ? "follow" : "unfollow",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setFollowed(data.following);
    } catch {
      setFollowed(!next);
    } finally {
      setFollowBusy(false);
    }
  }

  return (
    <article className={`${card} p-5`}>
      <div className="flex items-center gap-3">
        <Avatar name={post.author.full_name} url={post.author.avatar_url} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[17px] font-extrabold uppercase tracking-tight text-neutral-900">
              {post.author.full_name}
            </span>
            <RoleBadge role={post.author.role} />
            {isDemoAuthor(post.author.id) && (
              <span className={DEMO_BADGE_CLASS}>Demo</span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-neutral-500">
            {timeAgo(post.created_at)} · {TYPE_LABEL[post.type] ?? post.type}
            {post.location ? ` · ${post.location}` : ""}
          </p>
        </div>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-[16px] leading-relaxed text-neutral-800">
        {post.body}
      </p>

      {post.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.image_url}
          alt="Post attachment"
          className="mt-3 max-h-72 w-full rounded-3xl object-cover"
          loading="lazy"
        />
      )}

      <div className="mt-4 flex items-center gap-5 border-t border-neutral-100 pt-3.5">
        <button
          type="button"
          onClick={toggleLike}
          disabled={likeBusy}
          aria-pressed={liked}
          className={`inline-flex items-center gap-1.5 text-[15px] font-semibold transition active:scale-95 disabled:opacity-60 ${
            liked ? "text-red-600" : "text-neutral-500"
          }`}
        >
          <span aria-hidden className="text-lg leading-none">
            {liked ? "❤️" : "♡"}
          </span>
          Like{likeCount > 0 ? ` ${likeCount}` : ""}
        </button>
        {linkComments ? (
          <Link
            href={`/community/${post.id}`}
            className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-neutral-500 transition active:scale-95"
          >
            <span aria-hidden className="text-lg leading-none">
              💬
            </span>
            Comment{post.comment_count > 0 ? ` ${post.comment_count}` : ""}
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-neutral-500">
            <span aria-hidden className="text-lg leading-none">
              💬
            </span>
            Comment{post.comment_count > 0 ? ` ${post.comment_count}` : ""}
          </span>
        )}
        <button
          type="button"
          onClick={share}
          aria-label="Share post"
          className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-neutral-500 transition active:scale-95"
        >
          <span aria-hidden className="text-lg leading-none">
            ↗
          </span>
          {shared ? "Copied!" : "Share"}
        </button>
        {!isOwn && (
          <button
            type="button"
            onClick={toggleFollow}
            disabled={followBusy}
            className={`ml-auto inline-flex items-center gap-1.5 text-[15px] font-semibold transition active:scale-95 disabled:opacity-60 ${
              followed ? "text-green-700" : "text-neutral-500"
            }`}
          >
            <span aria-hidden className="text-lg leading-none">
              {followed ? "✓" : "＋"}
            </span>
            {followed ? "Following" : "Follow"}
          </button>
        )}
      </div>
    </article>
  );
}
