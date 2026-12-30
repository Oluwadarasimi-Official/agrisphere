"use client";

import type { ReactNode } from "react";

const CLASSES: Record<string, string> = {
  planned: "bg-neutral-100 text-neutral-700 border-neutral-200",
  planted: "bg-sky-100 text-sky-900 border-sky-200",
  growing: "bg-green-100 text-green-900 border-green-200",
  harvested: "bg-amber-100 text-amber-900 border-amber-200",
  failed: "bg-red-100 text-red-900 border-red-200",
  working: "bg-green-100 text-green-900 border-green-200",
  maintenance: "bg-amber-100 text-amber-900 border-amber-200",
  broken: "bg-red-100 text-red-900 border-red-200",
  pending: "bg-amber-100 text-amber-900 border-amber-200",
  done: "bg-green-100 text-green-900 border-green-200",
};

export function statusPillClass(status: string): string {
  return CLASSES[status] ?? "bg-neutral-100 text-neutral-700 border-neutral-200";
}

export function StatusPill({ status, children }: { status: string; children?: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusPillClass(status)}`}
    >
      {children ?? status.replace(/_/g, " ")}
    </span>
  );
}
