"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import FeedCard, { type FeedPost } from "./FeedCard";
import Composer from "./Composer";
import { card, chipActive, chipBase, chipIdle, pageSub, pageTitle } from "./styles";

const TABS = [
  { id: "foryou", label: "For You" },
  { id: "following", label: "Following" },
  { id: "farmers", label: "Farmers" },
  { id: "questions", label: "Questions" },
];

/** Community feed: tabs, composer, paginated post list. */
export default function CommunityFeed({ initialTab }: { initialTab: string }) {
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id);
    });
  }, []);

  const load = useCallback(
    async (p: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetch(`/api/posts?tab=${initialTab}&page=${p}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load posts");
        setPosts((prev) => (append ? [...prev, ...data.posts] : data.posts));
        setHasMore(data.hasMore);
        setPage(p);
      } catch (e) {
        if (!append) setError(e instanceof Error ? e.message : "Could not load posts");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [initialTab]
  );

  useEffect(() => {
    setPosts([]);
    setPage(1);
    setHasMore(true);
    load(1, false);
  }, [load]);

  return (
    <div className="page">
      <h1 className={pageTitle}>Community</h1>
      <p className={pageSub}>Share, learn and connect with the agricultural world.</p>

      <nav
        className="no-scrollbar -mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 pb-1"
        aria-label="Feed tabs"
      >
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/community?tab=${t.id}`}
            scroll={false}
            className={`${chipBase} ${initialTab === t.id ? chipActive : chipIdle}`}
            aria-current={initialTab === t.id ? "page" : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-4">
        <Composer onPosted={(p) => setPosts((prev) => [p, ...prev])} />
      </div>

      <div className="mt-4 grid gap-4">
        {loading ? (
          <>
            <div className={`${card} h-40`} />
            <div className={`${card} h-40`} />
          </>
        ) : error ? (
          <div className={`${card} p-6 text-center`}>
            <p className="font-semibold text-neutral-700">{error}</p>
            <button
              type="button"
              onClick={() => load(1, false)}
              className="mt-3 font-bold text-green-700"
            >
              Try again
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className={`${card} p-8 text-center`}>
            <p className="text-lg font-bold text-neutral-800">No posts here yet</p>
            <p className="mt-1 text-neutral-500">
              {initialTab === "following"
                ? "Follow farmers and traders to see their posts here."
                : "Be the first to share something with the community."}
            </p>
          </div>
        ) : (
          posts.map((p) => <FeedCard key={p.id} post={p} userId={userId} />)
        )}
      </div>

      {!loading && !error && hasMore && posts.length > 0 && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => load(page + 1, true)}
            disabled={loadingMore}
            className={`${chipBase} ${chipIdle} disabled:opacity-50`}
          >
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
