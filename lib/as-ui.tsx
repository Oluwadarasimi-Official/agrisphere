import type { ReactNode } from "react";

/**
 * Shared presentational components matching the AgriSphere site design:
 * pale mint background, white very-rounded cards, huge extrabold dark
 * titles with small green eyebrow caps, pill chips (active = solid green),
 * solid emerald rounded-full buttons.
 */

export function AsPage({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`mx-auto w-full px-4 pb-32 pt-5 sm:pt-8 ${
        wide ? "max-w-6xl" : "max-w-3xl sm:max-w-5xl"
      }`}
    >
      {children}
    </div>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#0c8a4a]">
      {children}
    </p>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
      {children}
    </h1>
  );
}

export function Subtitle({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-[15px] text-neutral-500">{children}</p>;
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[2rem] bg-white p-5 shadow-[0_10px_35px_rgba(6,80,45,0.07)] sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#0c9b4e] px-6 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.98] disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-6 py-3 text-[15px] font-bold text-neutral-800 shadow-sm transition active:scale-[0.98] disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function DangerButton({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-red-900/20 transition active:scale-[0.98] disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Chip({
  active,
  children,
  className = "",
  onClick,
}: {
  active?: boolean;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-[0.97] ${
        active
          ? "bg-[#0b7a43] text-white shadow-md shadow-green-900/20"
          : "border border-neutral-200 bg-white text-neutral-500"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function FieldLabel({
  children,
  htmlFor,
}: {
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[15px] font-bold text-neutral-900"
    >
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-[1.5rem] border border-neutral-200 bg-white px-5 py-3.5 text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/20";

export function StatusPill({ status }: { status: string }) {
  const label = status.replace(/_/g, " ");
  let cls = "bg-neutral-100 text-neutral-700 border-neutral-200";
  switch (status) {
    case "pending":
      cls = "bg-amber-100 text-amber-900 border-amber-200";
      break;
    case "accepted":
    case "assigned":
      cls = "bg-sky-100 text-sky-900 border-sky-200";
      break;
    case "in_transit":
      cls = "bg-violet-100 text-violet-900 border-violet-200";
      break;
    case "completed":
    case "delivered":
    case "reviewed":
      cls = "bg-green-100 text-green-900 border-green-200";
      break;
    case "cancelled":
    case "removed":
      cls = "bg-red-100 text-red-900 border-red-200";
      break;
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold capitalize ${cls}`}
    >
      {label}
    </span>
  );
}

export function EmptyState({
  emoji,
  title,
  body,
}: {
  emoji: string;
  title: string;
  body: string;
}) {
  return (
    <Card className="py-10 text-center">
      <p className="text-4xl">{emoji}</p>
      <p className="mt-3 text-lg font-extrabold text-neutral-900">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-neutral-500">{body}</p>
    </Card>
  );
}
