/**
 * Shared visual language for the Trader Finance module, matching the current
 * AgriSphere site exactly: pale mint page background, solid white very-rounded
 * cards, huge extrabold dark titles with small green eyebrow caps, pill chips
 * (white bordered, active = solid dark green), solid emerald rounded-full
 * buttons, and white stat cards with huge green numbers + gray labels.
 */

export const ui = {
  /** Page shell (mint background comes from body). */
  page: "mx-auto w-full max-w-3xl px-4 pb-36 pt-5 sm:max-w-5xl",
  /** Small green eyebrow caps above a page title. */
  eyebrow: "text-[13px] font-extrabold uppercase tracking-[0.22em] text-green-600",
  /** Huge extrabold near-black page title. */
  title: "mt-1 text-4xl font-black tracking-tight text-neutral-900 sm:text-5xl",
  /** Gray subtitle under the title. */
  subtitle: "mt-2 text-[15px] text-neutral-500",
  /** Solid white very-rounded card with a soft shadow. */
  card: "rounded-[2rem] bg-white p-5 shadow-[0_10px_30px_rgba(0,0,0,0.05)]",
  /** Pill chip — white bordered; add ui.chipActive when selected. */
  chip: "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-bold text-neutral-600 transition active:scale-95",
  chipActive: "border-green-700 bg-green-700 text-white shadow-md shadow-green-700/20",
  /** Solid emerald rounded-full primary button. */
  btnPrimary:
    "inline-flex items-center justify-center gap-2 rounded-full bg-green-600 px-7 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-green-600/25 transition active:scale-[0.98] disabled:opacity-50",
  /** White rounded-full secondary button. */
  btnSecondary:
    "inline-flex items-center justify-center gap-2 rounded-full border border-neutral-200 bg-white px-7 py-3.5 text-[15px] font-bold text-neutral-800 transition active:scale-[0.98] disabled:opacity-50",
  /** Small white rounded-full icon/link button. */
  btnIcon:
    "inline-flex items-center justify-center rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold text-neutral-700 transition active:scale-95",
  /** Text input — white, softly rounded, light border. */
  input:
    "w-full rounded-3xl border border-neutral-200 bg-white px-5 py-3.5 text-[15px] text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/20",
  label: "mb-1.5 block text-sm font-bold text-neutral-800",
  /** White stat card. */
  stat: "rounded-[2rem] bg-white p-5 text-center shadow-[0_10px_30px_rgba(0,0,0,0.05)]",
  /** Huge green number inside a stat card. */
  statNumber: "text-3xl font-black tracking-tight text-green-600 sm:text-4xl",
  /** Gray label under a stat number. */
  statLabel: "mt-1 text-[13px] font-medium text-neutral-500",
  /** Section heading inside a page. */
  sectionTitle: "text-xl font-extrabold tracking-tight text-neutral-900",
  /** Muted helper text. */
  muted: "text-sm text-neutral-500",
  /** Error banner. */
  error:
    "rounded-3xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-semibold text-red-700",
  /** Success banner. */
  success:
    "rounded-3xl border border-green-200 bg-green-50 px-5 py-3.5 text-sm font-semibold text-green-800",
};

export function PageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-5">
      <p className={ui.eyebrow}>{eyebrow}</p>
      <h1 className={ui.title}>{title}</h1>
      {subtitle ? <p className={ui.subtitle}>{subtitle}</p> : null}
    </header>
  );
}

export function StatusPill({ status }: { status: string }) {
  const s = status.toLowerCase();
  const cls =
    s === "paid" || s === "settled"
      ? "bg-green-100 text-green-800"
      : s === "partial" || s === "credit"
        ? "bg-amber-100 text-amber-800"
        : "bg-neutral-100 text-neutral-600";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${cls}`}
    >
      {status}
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
  body?: string;
}) {
  return (
    <div className={`${ui.card} py-12 text-center`}>
      <p className="text-4xl">{emoji}</p>
      <p className="mt-3 text-lg font-extrabold text-neutral-900">{title}</p>
      {body ? <p className={`${ui.muted} mt-1`}>{body}</p> : null}
    </div>
  );
}

export function BizMissing() {
  return (
    <div className={ui.page}>
      <div className={`${ui.card} py-12 text-center`}>
        <p className="text-4xl">🏪</p>
        <p className="mt-3 text-lg font-extrabold text-neutral-900">
          No business selected
        </p>
        <p className={`${ui.muted} mt-1`}>
          Open this page from your business dashboard so we know which business
          to show.
        </p>
      </div>
    </div>
  );
}
