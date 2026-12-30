"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  FieldLabel,
  inputClass,
  PrimaryButton,
  SecondaryButton,
  EmptyState,
} from "@/lib/as-ui";
import { api } from "../../_components/api";
import TaskRow from "../../_components/TaskRow";
import type { FarmTask } from "../../_types";

export default function TasksManager({
  farmId,
  tasks,
}: {
  farmId: string;
  tasks: FarmTask[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pending = tasks.filter((t) => t.status === "pending");
  const done = tasks.filter((t) => t.status === "done");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Describe the task.");
      return;
    }
    setSaving(true);
    try {
      await api(`/api/farms/${farmId}/tasks`, "POST", {
        title: title.trim(),
        due_date: due || undefined,
      });
      setTitle("");
      setDue("");
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add task");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          Tasks ({pending.length} pending)
        </h2>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green-900/20 transition active:scale-[0.97]"
        >
          {showForm ? "Close" : "＋ Add task"}
        </button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <FieldLabel>Task *</FieldLabel>
              <input
                className={inputClass}
                placeholder="e.g. Apply fertilizer to the maize field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={240}
                autoFocus
              />
            </div>
            <div>
              <FieldLabel>Due date</FieldLabel>
              <input
                type="date"
                className={inputClass}
                value={due}
                onChange={(e) => setDue(e.target.value)}
              />
              <p className="mt-1.5 text-xs text-neutral-500">
                🔔 Tasks due within 3 days trigger an in-app reminder.
              </p>
            </div>
            {error && (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <PrimaryButton type="submit" disabled={saving} className="flex-1">
                {saving ? "Adding…" : "Add task"}
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setShowForm(false)}>
                Cancel
              </SecondaryButton>
            </div>
          </form>
        </Card>
      )}

      {tasks.length === 0 && !showForm ? (
        <EmptyState
          emoji="✅"
          title="No tasks yet"
          body="Add your first task — e.g. “Weed the north plot” — and tick it off when done."
        />
      ) : (
        <>
          <div className="space-y-2">
            {pending.map((t) => (
              <TaskRow key={t.id} task={t} farmId={farmId} allowDelete />
            ))}
            {pending.length === 0 && (
              <Card className="py-6 text-center">
                <p className="text-sm font-bold text-neutral-600">
                  All caught up! No pending tasks. 🎉
                </p>
              </Card>
            )}
          </div>
          {done.length > 0 && (
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-widest text-neutral-400">
                Completed ({done.length})
              </h3>
              <div className="mt-2 space-y-2">
                {done.map((t) => (
                  <TaskRow key={t.id} task={t} farmId={farmId} allowDelete />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
