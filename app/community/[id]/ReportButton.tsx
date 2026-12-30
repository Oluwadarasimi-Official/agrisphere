"use client";

import { useState } from "react";
import { inputCls } from "../styles";

const REASONS = [
  "Spam",
  "Scam or fraud",
  "Harassment or hate",
  "Misinformation",
  "Inappropriate content",
  "Other",
];

/** Report button: reason select → POST /api/posts/[id]/report. */
export default function ReportButton({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${postId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send report");
      setDone(true);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send report");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <p className="text-sm font-medium text-neutral-400">
        ✓ Reported — our team will review this post.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-semibold text-neutral-400 transition hover:text-neutral-600 active:scale-95"
      >
        ⚑ Report
      </button>
    );
  }

  return (
    <div className="grid gap-2">
      <label className="text-sm font-bold text-neutral-700" htmlFor="report-reason">
        Why are you reporting this post?
      </label>
      <select
        id="report-reason"
        className={inputCls}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      >
        {REASONS.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {error && <p className="text-sm font-medium text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={sending}
          className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition active:scale-95 disabled:opacity-50"
        >
          {sending ? "Sending…" : "Send report"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-bold text-neutral-600 transition active:scale-95"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
