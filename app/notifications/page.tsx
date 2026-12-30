"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AsPage,
  EmptyState,
  Eyebrow,
  PageTitle,
  Subtitle,
} from "@/lib/as-ui";
import { timeAgo } from "@/app/community/time";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

const TYPE_EMOJI: Record<string, string> = {
  order: "🧺",
  message: "💬",
  community: "👥",
  academy: "🎓",
  service: "🛠️",
  delivery: "🚚",
  farm: "🌾",
  system: "🔔",
};

/** Own notification list. Unread items are highlighted; tapping one marks
 *  it read and follows its link. */
export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      const json = await res.json();
      setItems(Array.isArray(json.items) ? json.items : []);
    } catch {
      // keep previous list on transient failure
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function markIds(ids: string[]) {
    if (ids.length === 0) return;
    setItems((prev) =>
      prev.map((n) => (ids.includes(n.id) ? { ...n, is_read: true } : n))
    );
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
    } catch {
      // optimistic update already applied; next load re-syncs
    }
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
    } finally {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setMarkingAll(false);
    }
  }

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <AsPage>
      <Eyebrow>Stay in the loop</Eyebrow>
      <div className="mt-1 flex items-end justify-between gap-3">
        <div>
          <PageTitle>Notifications</PageTitle>
          <Subtitle>
            {unreadCount > 0
              ? `${unreadCount} unread`
              : "You're all caught up"}
          </Subtitle>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            disabled={markingAll}
            className="shrink-0 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.98] disabled:opacity-50"
          >
            {markingAll ? "Marking…" : "Mark all read"}
          </button>
        )}
      </div>

      <div className="mt-6 space-y-3">
        {loading ? (
          <>
            <div className="skeleton h-24 w-full" />
            <div className="skeleton h-24 w-full" />
            <div className="skeleton h-24 w-full" />
          </>
        ) : items.length === 0 ? (
          <EmptyState
            emoji="🔔"
            title="No notifications yet"
            body="Orders, messages, deliveries and community activity will show up here."
          />
        ) : (
          items.map((n) => {
            const inner = (
              <>
                <div className="flex items-start gap-3.5">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-50 text-xl"
                    aria-hidden
                  >
                    {TYPE_EMOJI[n.type] ?? "🔔"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[15px] font-extrabold text-neutral-900">
                        {n.title}
                      </p>
                      <span className="shrink-0 text-xs font-semibold text-neutral-400">
                        {timeAgo(n.created_at)}
                      </span>
                    </div>
                    {n.body && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-neutral-500">
                        {n.body}
                      </p>
                    )}
                  </div>
                  {!n.is_read && (
                    <span
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-green-600"
                      aria-label="Unread"
                    />
                  )}
                </div>
              </>
            );
            const cls = `block w-full rounded-[1.75rem] p-4 text-left shadow-[0_10px_35px_rgba(6,80,45,0.07)] transition active:scale-[0.99] ${
              n.is_read
                ? "bg-white"
                : "border border-green-200 bg-green-50/70"
            }`;
            const handleTap = n.is_read ? undefined : () => markIds([n.id]);

            if (n.link) {
              return (
                <Link key={n.id} href={n.link} onClick={handleTap} className={cls}>
                  {inner}
                </Link>
              );
            }
            return (
              <button
                key={n.id}
                type="button"
                onClick={handleTap}
                className={cls}
              >
                {inner}
              </button>
            );
          })
        )}
      </div>
    </AsPage>
  );
}
