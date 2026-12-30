import Link from "next/link";
import { Card } from "@/lib/as-ui";
import type { CropPlan, FarmActivity, FarmTask, Harvest } from "../../_types";

interface DayMarks {
  tasks: string[];
  activities: string[];
  harvests: string[];
  crops: string[];
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, (m - 1) + delta, 1);
  return monthKey(d);
}

function monthName(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}

/**
 * Month calendar with markers: tasks (emerald), activities (sky),
 * harvests (amber), crop planting/expected-harvest (green).
 * Prev/next navigate via ?tab=calendar&month=YYYY-MM.
 */
export default function CalendarGrid({
  farmId,
  monthParam,
  tasks,
  activities,
  harvests,
  crops,
}: {
  farmId: string;
  monthParam?: string;
  tasks: FarmTask[];
  activities: FarmActivity[];
  harvests: Harvest[];
  crops: CropPlan[];
}) {
  const now = new Date();
  const validMonth = monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : monthKey(now);
  const [y, m] = validMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  // Monday-first offset
  const lead = (first.getDay() + 6) % 7;

  const marks = new Map<string, DayMarks>();
  const mark = (date: string | null | undefined, kind: keyof DayMarks, label: string) => {
    if (!date || !date.startsWith(validMonth)) return;
    const cur = marks.get(date) ?? { tasks: [], activities: [], harvests: [], crops: [] };
    cur[kind].push(label);
    marks.set(date, cur);
  };

  for (const t of tasks) {
    if (t.status === "pending") mark(t.due_date, "tasks", t.title);
  }
  for (const a of activities) mark(a.activity_date, "activities", a.type);
  for (const h of harvests) mark(h.harvest_date, "harvests", `${h.crop} (${h.quantity}${h.unit})`);
  for (const c of crops) {
    mark(c.planting_date, "crops", `Plant ${c.crop}`);
    mark(c.expected_harvest_date, "crops", `Harvest ${c.crop} (expected)`);
  }

  const cells: (Date | null)[] = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(y, m - 1, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;

  const base = `/farm/${farmId}?tab=calendar&month=`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link
          href={base + shiftMonth(validMonth, -1)}
          className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold text-neutral-700 transition active:scale-[0.97]"
        >
          ← Prev
        </Link>
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          {monthName(validMonth)}
        </h2>
        <Link
          href={base + shiftMonth(validMonth, 1)}
          className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-bold text-neutral-700 transition active:scale-[0.97]"
        >
          Next →
        </Link>
      </div>

      <Card className="!p-3 sm:!p-4">
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((w) => (
            <div
              key={w}
              className="py-1 text-center text-[11px] font-extrabold uppercase tracking-widest text-neutral-400"
            >
              {w}
            </div>
          ))}
          {cells.map((d, i) => {
            if (!d) return <div key={`e-${i}`} className="min-h-[52px] sm:min-h-[64px]" />;
            const key = `${validMonth}-${String(d.getDate()).padStart(2, "0")}`;
            const mk = marks.get(key);
            const isToday = key === todayKey;
            return (
              <div
                key={key}
                className={`min-h-[52px] rounded-xl border p-1 sm:min-h-[64px] ${
                  isToday
                    ? "border-[#0b7a43] bg-emerald-50"
                    : "border-neutral-100 bg-white"
                }`}
              >
                <p
                  className={`text-center text-xs font-extrabold ${
                    isToday ? "text-[#0b7a43]" : "text-neutral-600"
                  }`}
                >
                  {d.getDate()}
                </p>
                <div className="mt-1 flex flex-wrap justify-center gap-0.5 px-0.5">
                  {mk?.tasks.slice(0, 3).map((_, j) => (
                    <span key={`t-${j}`} className="h-1.5 w-1.5 rounded-full bg-[#0b7a43]" title="Task due" />
                  ))}
                  {mk?.activities.slice(0, 3).map((_, j) => (
                    <span key={`a-${j}`} className="h-1.5 w-1.5 rounded-full bg-sky-500" title="Activity" />
                  ))}
                  {mk?.harvests.slice(0, 3).map((_, j) => (
                    <span key={`h-${j}`} className="h-1.5 w-1.5 rounded-full bg-amber-500" title="Harvest" />
                  ))}
                  {mk?.crops.slice(0, 3).map((_, j) => (
                    <span key={`c-${j}`} className="h-1.5 w-1.5 rounded-full bg-lime-500" title="Crop date" />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex flex-wrap gap-3 px-1 text-xs font-semibold text-neutral-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#0b7a43]" /> Task due
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-500" /> Activity
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> Harvest
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-lime-500" /> Crop date
        </span>
      </div>
    </div>
  );
}
