"use client";

import { useState } from "react";
import { Avatar, type Author } from "../FeedCard";
import { timeAgo } from "../time";
import { card, inputCls } from "../styles";

export interface CommentNode {
  id: string;
  post_id: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  author: Author | null;
  replies: CommentNode[];
}

function CommentItem({
  comment,
  userId,
  onReply,
  replyingTo,
  setReplyingTo,
}: {
  comment: CommentNode;
  userId: string;
  onReply: (parentId: string, body: string) => Promise<void>;
  replyingTo: string | null;
  setReplyingTo: (id: string | null) => void;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  async function submitReply() {
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      await onReply(comment.id, draft.trim());
      setDraft("");
      setReplyingTo(null);
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <div className="flex items-start gap-3">
        <Avatar name={comment.author?.full_name ?? "?"} url={comment.author?.avatar_url} size="sm" />
        <div className="min-w-0 flex-1 rounded-2xl bg-neutral-50 px-4 py-3">
          <p className="text-sm">
            <span className="font-bold text-neutral-900">{comment.author?.full_name ?? "Unknown"}</span>{" "}
            <span className="text-neutral-400">· {timeAgo(comment.created_at)}</span>
          </p>
          <p className="mt-1 whitespace-pre-wrap text-[15px] text-neutral-800">{comment.body}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
        className="ml-12 mt-1 text-sm font-bold text-green-700"
      >
        Reply
      </button>
      {replyingTo === comment.id && (
        <div className="ml-12 mt-2 flex gap-2">
          <input
            className={inputCls}
            placeholder={`Reply to ${comment.author?.full_name ?? "them"}…`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={500}
            aria-label="Reply text"
          />
          <button
            type="button"
            onClick={submitReply}
            disabled={sending || !draft.trim()}
            className="shrink-0 rounded-2xl bg-green-700 px-4 font-bold text-white transition active:scale-95 disabled:opacity-50"
          >
            {sending ? "…" : "Reply"}
          </button>
        </div>
      )}
      {comment.replies.length > 0 && (
        <div className="ml-6 mt-3 grid gap-3 border-l-2 border-green-100 pl-4 sm:ml-9">
          {comment.replies.map((r) => (
            <CommentItem
              key={r.id}
              comment={r}
              userId={userId}
              onReply={onReply}
              replyingTo={replyingTo}
              setReplyingTo={setReplyingTo}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Comment thread with one level of replies + comment form. */
export default function CommentSection({
  postId,
  userId,
  initialComments,
}: {
  postId: string;
  userId: string;
  initialComments: CommentNode[];
}) {
  const [comments, setComments] = useState<CommentNode[]>(initialComments);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function postComment(body: string, parentId?: string): Promise<CommentNode> {
    const res = await fetch(`/api/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, parentId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not post comment");
    return data.comment as CommentNode;
  }

  async function submitTop() {
    if (!draft.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const c = await postComment(draft.trim());
      setComments((prev) => [...prev, c]);
      setDraft("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not post comment");
    } finally {
      setSending(false);
    }
  }

  async function submitReply(topId: string, body: string) {
    const c = await postComment(body, topId);
    // API flattens to one level; attach to the matching top-level comment.
    const effectiveTop = c.parent_id ?? topId;
    setComments((prev) =>
      prev.map((t) =>
        t.id === effectiveTop ? { ...t, replies: [...t.replies, c] } : t
      )
    );
  }

  return (
    <section className={`${card} mt-4 p-5`} aria-label="Comments">
      <h2 className="text-lg font-extrabold text-neutral-900">
        Comments {comments.length > 0 && <span className="text-neutral-400">({comments.length})</span>}
      </h2>

      <div className="mt-3 flex gap-2">
        <input
          className={inputCls}
          placeholder="Write a comment…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={500}
          aria-label="Comment text"
        />
        <button
          type="button"
          onClick={submitTop}
          disabled={sending || !draft.trim()}
          className="shrink-0 rounded-2xl bg-green-700 px-5 font-bold text-white transition active:scale-95 disabled:opacity-50"
        >
          {sending ? "…" : "Post"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}

      <div className="mt-5 grid gap-4">
        {comments.length === 0 ? (
          <p className="text-center text-sm text-neutral-400">
            No comments yet — start the conversation.
          </p>
        ) : (
          comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              userId={userId}
              onReply={submitReply}
              replyingTo={replyingTo}
              setReplyingTo={setReplyingTo}
            />
          ))
        )}
      </div>
    </section>
  );
}
