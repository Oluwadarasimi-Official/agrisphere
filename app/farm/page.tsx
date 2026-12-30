import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatNairaShort } from "@/lib/money";
import {
  AsPage,
  Eyebrow,
  PageTitle,
  Subtitle,
  Card,
  EmptyState,
} from "@/lib/as-ui";
import TaskRow from "./_components/TaskRow";
import type { FarmSummary, FarmTask } from "./_types";

export const metadata = { title: "Farm Management — AgriSphere" };

const ACTIVE_CROP_STATUSES = new Set(["planted", "growing"]);

function todayPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function FarmDashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <AsPage>
        <Card className="py-10 text-center">
          <p className="text-4xl">🔒</p>
          <p className="mt-3 text-lg font-extrabold text-neutral-900">
            Sign in required
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Sign in to manage your farms.
          </p>
        </Card>
      </AsPage>
    );
  }

  const year = new Date().getFullYear();
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const [
    { data: farmRows },
    { data: taskRows },
    { data: expenseRows },
    { data: activityRows },
    { data: harvestRows },
  ] = await Promise.all([
    supabase
      .from("as_farms")
      .select(
        "id, owner_id, name, location, size_hectares, created_at, as_fields(id), as_crop_plans(id, status)"
      )
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("as_farm_tasks")
      .select("id, farm_id, title, due_date, status, created_at")
      .eq("status", "pending")
      .lte("due_date", todayPlus(7))
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(20),
    supabase
      .from("as_farm_expenses")
      .select("amount_kobo, farm_id")
      .gte("expense_date", yearStart)
      .lte("expense_date", yearEnd),
    supabase
      .from("as_farm_activities")
      .select("cost_kobo, farm_id")
      .gte("activity_date", yearStart)
      .lte("activity_date", yearEnd),
    supabase
      .from("as_harvests")
      .select("revenue_kobo, farm_id")
      .gte("harvest_date", yearStart)
      .lte("harvest_date", yearEnd),
  ]);

  const farms: FarmSummary[] = ((farmRows ?? []) as Record<string, unknown>[]).map(
    (f) => {
      const fields = (f.as_fields ?? []) as { id: string }[];
      const plans = (f.as_crop_plans ?? []) as { id: string; status: string }[];
      return {
        id: f.id as string,
        owner_id: f.owner_id as string,
        name: f.name as string,
        location: f.location as string | null,
        size_hectares: f.size_hectares as number | null,
        created_at: f.created_at as string,
        field_count: fields.length,
        active_crop_count: plans.filter((p) =>
          ACTIVE_CROP_STATUSES.has(p.status)
        ).length,
      };
    }
  );

  const farmIds = new Set(farms.map((f) => f.id));
  const farmNames = new Map(farms.map((f) => [f.id, f.name]));

  const tasks: FarmTask[] = ((taskRows ?? []) as FarmTask[]).filter((t) =>
    farmIds.has(t.farm_id)
  );

  const expenseKobo = ((expenseRows ?? []) as { amount_kobo: number; farm_id: string }[])
    .filter((e) => farmIds.has(e.farm_id))
    .reduce((s, e) => s + (Number(e.amount_kobo) || 0), 0);
  const activityKobo = ((activityRows ?? []) as { cost_kobo: number; farm_id: string }[])
    .filter((a) => farmIds.has(a.farm_id))
    .reduce((s, a) => s + (Number(a.cost_kobo) || 0), 0);
  const harvestKobo = ((harvestRows ?? []) as { revenue_kobo: number; farm_id: string }[])
    .filter((h) => farmIds.has(h.farm_id))
    .reduce((s, h) => s + (Number(h.revenue_kobo) || 0), 0);

  const totalHectares = farms.reduce(
    (s, f) => s + (Number(f.size_hectares) || 0),
    0
  );
  const activeCrops = farms.reduce((s, f) => s + f.active_crop_count, 0);

  const stats = [
    { emoji: "🗺️", value: totalHectares > 0 ? `${totalHectares.toLocaleString()} ha` : "—", label: "Total land" },
    { emoji: "🌱", value: String(activeCrops), label: "Active crops" },
    { emoji: "💰", value: formatNairaShort(expenseKobo + activityKobo), label: `${year} expenses` },
    { emoji: "🌾", value: formatNairaShort(harvestKobo), label: `${year} harvest revenue` },
  ];

  return (
    <AsPage>
      <Eyebrow>Grow</Eyebrow>
      <PageTitle>Farm Management</PageTitle>
      <Subtitle>
        Track your fields, crops, tasks, expenses and harvests — all in one place.
      </Subtitle>

      {/* Hero */}
      <div className="mt-5 overflow-hidden rounded-[2rem] bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-600 p-6 text-white shadow-xl shadow-emerald-900/30 sm:p-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-emerald-200">
          Your farms
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {farms.length === 0
            ? "Add your first farm to get started"
            : `${farms.length} farm${farms.length === 1 ? "" : "s"} under your care`}
        </h2>
        <p className="mt-2 max-w-md text-[15px] text-emerald-100/90">
          Log activities, plan crops, track costs and see exactly what each season earns you.
        </p>
        <Link
          href="/farm/new"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[15px] font-bold text-emerald-800 shadow-lg transition active:scale-[0.98]"
        >
          ＋ New farm
        </Link>
      </div>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-[1.75rem] bg-white p-4 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)] sm:p-5"
          >
            <p className="text-2xl">{s.emoji}</p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0b7a43] sm:text-3xl">
              {s.value}
            </p>
            <p className="mt-1 text-xs font-medium text-neutral-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Upcoming tasks */}
      <div className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
            Upcoming tasks
          </h2>
          <p className="text-xs font-medium text-neutral-500">Due within 7 days</p>
        </div>
        <div className="mt-3 space-y-2">
          {tasks.length === 0 ? (
            <Card className="py-6 text-center">
              <p className="text-3xl">✅</p>
              <p className="mt-2 text-sm font-bold text-neutral-700">
                Nothing due in the next 7 days
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Add tasks inside a farm to stay on top of the season.
              </p>
            </Card>
          ) : (
            tasks.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                farmId={t.farm_id}
                farmName={farmNames.get(t.farm_id)}
              />
            ))
          )}
        </div>
      </div>

      {/* Farm cards */}
      <div className="mt-8">
        <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
          My farms
        </h2>
        {farms.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              emoji="🚜"
              title="No farms yet"
              body="Create your first farm to start tracking fields, crops and seasons."
            />
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {farms.map((f) => (
              <Link key={f.id} href={`/farm/${f.id}`} className="block">
                <Card className="transition active:scale-[0.99] hover:shadow-[0_14px_40px_rgba(6,80,45,0.12)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-lg font-extrabold tracking-tight text-neutral-900">
                        {f.name}
                      </h3>
                      <p className="mt-0.5 truncate text-sm text-neutral-500">
                        📍 {f.location || "Location not set"}
                        {f.size_hectares != null &&
                          ` · ${Number(f.size_hectares).toLocaleString()} ha`}
                      </p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-2xl">
                      🚜
                    </span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <span className="rounded-full bg-neutral-100 px-3.5 py-1.5 text-xs font-bold text-neutral-700">
                      🗺️ {f.field_count} field{f.field_count === 1 ? "" : "s"}
                    </span>
                    <span className="rounded-full bg-neutral-100 px-3.5 py-1.5 text-xs font-bold text-neutral-700">
                      🌱 {f.active_crop_count} active crop{f.active_crop_count === 1 ? "" : "s"}
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AsPage>
  );
}
