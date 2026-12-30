"use client";

import { useState } from "react";
import type { FeedPost } from "./FeedCard";
import { card, chipActive, chipBase, chipIdle, inputCls } from "./styles";

const TYPES = [
  { id: "post", label: "Post" },
  { id: "tip", label: "Tip" },
  { id: "question", label: "Question" },
  { id: "showcase", label: "Showcase" },
];

/** Composer card: type chips, textarea, optional image URL + location, Post button. */
export default function Composer({ onPosted }: { onPosted: (p: FeedPost) => void }) {
  const [type, setType] = useState("post");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [location, setLocation] = useState("");
  const [showExtras, setShowExtras] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (posting || !body.trim()) return;
    setPosting(true);
    setError(null);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          body: body.trim(),
          imageUrl: imageUrl.trim() || undefined,
          location: location.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not post");
      setBody("");
      setImageUrl("");
      setLocation("");
      setShowExtras(false);
      onPosted(data.post as FeedPost);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not post");
    } finally {
      setPosting(false);
    }
  }

  return (
    <section className={`${card} p-5`} aria-label="Create a post">
      <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
        {TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setType(t.id)}
            className={`${chipBase} ${type === t.id ? chipActive : chipIdle}`}
            aria-pressed={type === t.id}
          >
            {t.label}
          </button>
        ))}
      </div>

      <textarea
        className={`${inputCls} mt-3 min-h-[120px] resize-y`}
        placeholder="Share an agricultural tip, update, or showcase..."
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={2000}
        aria-label="Post text"
      />

      {showExtras && (
        <div className="mt-3 grid gap-2.5">
          <input
            className={inputCls}
            placeholder="Image URL (optional)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            inputMode="url"
            aria-label="Image URL"
          />
          <input
            className={inputCls}
            placeholder="Location (optional)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            maxLength={120}
            aria-label="Location"
          />
        </div>
      )}

      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}

      <div className="mt-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowExtras((v) => !v)}
          aria-expanded={showExtras}
          aria-label="Add image or location"
          className={`flex h-11 w-11 items-center justify-center rounded-2xl text-xl transition active:scale-95 ${
            showExtras ? "bg-green-700 text-white" : "text-neutral-500 hover:bg-neutral-100"
          }`}
        >
          <span aria-hidden>🖼️</span>
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={posting || !body.trim()}
          className="inline-flex items-center gap-2 rounded-2xl bg-green-700 px-6 py-3.5 font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.97] disabled:opacity-50"
        >
          <span aria-hidden>✈️</span>
          {posting ? "Posting…" : "Post"}
        </button>
      </div>
    </section>
  );
}
