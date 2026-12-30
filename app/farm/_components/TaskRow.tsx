"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { FarmTask } from "../_types";
import { dueLabel } from "../_types";

export default function TaskRow({
  task,
  farmId,
  farmName,
  allowDelete = false,
}: {
  task: FarmTask;
  farmId: string;
  farmName?: string | null;
  allowDelete?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const done = task.status === "done";

  async function toggle() {
    setBusy(true);
    try {
      const res = await fetch(`/api/farms/${farmId}/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: done ? "pending" : "done" }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Could not update task");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not update task");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this task?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/farms/${farmId}/tasks/${task.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Could not delete task");
      router.refresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not delete task");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-neutral-100 bg-white px-4 py-3">
      <button
        onClick={toggle}
        disabled={busy}
        aria-label={done ? "Mark as pending" : "Mark as done"}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-sm transition ${
          done
            ? "border-[#0b7a43] bg-[#0b7a43] text-white"
            : "border-neutral-300 bg-white text-transparent hover:border-[#0b7a43]"
        }`}
      >
        ✓
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-[15px] font-bold text-neutral-900 ${
            done ? "line-through opacity-50" : ""
          }`}
        >
          {task.title}
        </p>
        <p className="mt-0.5 text-xs text-neutral-500">
          {dueLabel(task.due_date)}
          {farmName ? ` · ${farmName}` : ""}
        </p>
      </div>
      {!done && task.due_date && (
        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
          {dueLabel(task.due_date)}
        </span>
      )}
      {allowDelete && (
        <button
          onClick={remove}
          disabled={busy}
          aria-label="Delete task"
          className="shrink-0 rounded-full px-2 py-1 text-lg text-neutral-300 transition hover:text-red-600"
        >
          ×
        </button>
      )}
    </div>
  );
}
