"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function EnrollButton({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enroll() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/academy/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not enroll");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not enroll");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={enroll}
        disabled={loading}
        className="w-full rounded-full bg-emerald-700 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-900/25 transition active:scale-[0.98] disabled:opacity-50 sm:w-auto"
      >
        {loading ? "Enrolling…" : "Enroll free"}
      </button>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}

export function MarkCompleteButton({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markComplete() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/academy/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save progress");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save progress");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        onClick={markComplete}
        disabled={loading}
        className="w-full rounded-full bg-emerald-700 px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-900/25 transition active:scale-[0.98] disabled:opacity-50 sm:w-auto"
      >
        {loading ? "Saving…" : "✓ Mark as complete"}
      </button>
      {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}

const LEVEL_STYLES: Record<string, string> = {
  beginner: "bg-emerald-100 text-emerald-800",
  intermediate: "bg-amber-100 text-amber-800",
  advanced: "bg-rose-100 text-rose-800",
};

export function LevelBadge({ level }: { level: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold capitalize ${
        LEVEL_STYLES[level] ?? "bg-emerald-100 text-emerald-800"
      }`}
    >
      {level}
    </span>
  );
}

export function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-900/10">
      <div
        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 transition-all"
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  );
}
