import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatNaira, formatNairaShort } from "@/lib/money";
import {
  AsPage,
  Eyebrow,
  PageTitle,
  Subtitle,
  Card,
  EmptyState,
} from "@/lib/as-ui";
import TaskRow from "../_components/TaskRow";
import FieldsManager from "./_components/FieldsManager";
import CropsManager from "./_components/CropsManager";
import ActivitiesManager from "./_components/ActivitiesManager";
import TasksManager from "./_components/TasksManager";
import HarvestsManager from "./_components/HarvestsManager";
import ExpensesManager from "./_components/ExpensesManager";
import EquipmentManager from "./_components/EquipmentManager";
import ReportView from "./_components/ReportView";
import FarmSettings from "./_components/FarmSettings";
import CalendarGrid from "./_components/CalendarGrid";
import type {
  Farm,
  Field,
  CropPlan,
  FarmActivity,
  FarmTask,
  Harvest,
  FarmExpense,
  Equipment,
} from "../_types";
import {
  formatDate,
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPE_EMOJI,
} from "../_types";

export const metadata = { title: "Farm — AgriSphere" };

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "fields", label: "Fields" },
  { key: "crops", label: "Crops" },
  { key: "activities", label: "Activities" },
  { key: "tasks", label: "Tasks" },
  { key: "harvests", label: "Harvests" },
  { key: "expenses", label: "Expenses" },
  { key: "equipment", label: "Equipment" },
  { key: "calendar", label: "Calendar" },
  { key: "report", label: "Report" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function isTab(v: string | undefined): v is TabKey {
  return TABS.some((t) => t.key === v);
}

function todayPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function FarmDetailPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams?: { tab?: string; month?: string };
}) {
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
            Sign in to view your farm.
          </p>
        </Card>
      </AsPage>
    );
  }

  const { data: farmRow } = await supabase
    .from("as_farms")
    .select("id, owner_id, name, location, size_hectares, created_at")
    .eq("id", params.id)
    .maybeSingle();

  const farm = farmRow as Farm | null;
  if (!farm) notFound();
  const { data: profile } = await supabase
    .from("as_profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (farm.owner_id !== user.id && profile?.role !== "admin") notFound();

  const year = new Date().getFullYear();
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  const [
    { data: fieldRows },
    { data: cropRows },
    { data: activityRows },
    { data: taskRows },
    { data: harvestRows },
    { data: expenseRows },
    { data: equipmentRows },
  ] = await Promise.all([
    supabase
      .from("as_fields")
      .select("id, farm_id, name, size_hectares, soil_type")
      .eq("farm_id", farm.id)
      .order("name"),
    supabase
      .from("as_crop_plans")
      .select(
        "id, farm_id, field_id, crop, variety, planting_date, expected_harvest_date, status"
      )
      .eq("farm_id", farm.id)
      .order("planting_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("as_farm_activities")
      .select("id, farm_id, type, activity_date, details, cost_kobo")
      .eq("farm_id", farm.id)
      .order("activity_date", { ascending: false })
      .limit(100),
    supabase
      .from("as_farm_tasks")
      .select("id, farm_id, title, due_date, status, created_at")
      .eq("farm_id", farm.id)
      .order("status", { ascending: true })
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(100),
    supabase
      .from("as_harvests")
      .select("id, farm_id, crop, harvest_date, quantity, unit, revenue_kobo")
      .eq("farm_id", farm.id)
      .order("harvest_date", { ascending: false })
      .limit(100),
    supabase
      .from("as_farm_expenses")
      .select("id, farm_id, category, amount_kobo, expense_date, note")
      .eq("farm_id", farm.id)
      .order("expense_date", { ascending: false })
      .limit(100),
    supabase
      .from("as_equipment")
      .select("id, farm_id, name, status")
      .eq("farm_id", farm.id)
      .order("name"),
  ]);

  const fields = (fieldRows ?? []) as Field[];
  const fieldNames = new Map(fields.map((f) => [f.id, f.name]));
  const crops = ((cropRows ?? []) as CropPlan[]).map((c) => ({
    ...c,
    field_name: c.field_id ? fieldNames.get(c.field_id) ?? null : null,
  }));
  const activities = (activityRows ?? []) as FarmActivity[];
  const tasks = (taskRows ?? []) as FarmTask[];
  const harvests = (harvestRows ?? []) as Harvest[];
  const expenses = (expenseRows ?? []) as FarmExpense[];
  const equipment = (equipmentRows ?? []) as Equipment[];

  const tab: TabKey = isTab(searchParams?.tab) ? searchParams.tab : "overview";
  const baseHref = `/farm/${farm.id}`;

  // Overview numbers
  const pendingTasks = tasks.filter((t) => t.status === "pending");
  const upcomingTasks = pendingTasks.filter(
    (t) => t.due_date && t.due_date <= todayPlus(7)
  );
  const seasonExpenses = expenses
    .filter((e) => e.expense_date >= yearStart && e.expense_date <= yearEnd)
    .reduce((s, e) => s + (Number(e.amount_kobo) || 0), 0);
  const seasonActivityCosts = activities
    .filter((a) => a.activity_date >= yearStart && a.activity_date <= yearEnd)
    .reduce((s, a) => s + (Number(a.cost_kobo) || 0), 0);
  const seasonRevenue = harvests
    .filter((h) => h.harvest_date >= yearStart && h.harvest_date <= yearEnd)
    .reduce((s, h) => s + (Number(h.revenue_kobo) || 0), 0);
  const activeCrops = crops.filter((c) =>
    ["planted", "growing"].includes(c.status)
  ).length;
  const recentActivities = activities.slice(0, 5);

  return (
    <AsPage>
      <Link
        href="/farm"
        className="inline-flex items-center gap-1 text-sm font-bold text-neutral-500 hover:text-neutral-800"
      >
        ← My farms
      </Link>
      <div className="mt-2">
        <Eyebrow>Farm</Eyebrow>
        <PageTitle>{farm.name}</PageTitle>
        <Subtitle>
          📍 {farm.location || "Location not set"}
          {farm.size_hectares != null &&
            ` · ${Number(farm.size_hectares).toLocaleString()} hectares`}
        </Subtitle>
      </div>

      {/* Tab chips */}
      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`${baseHref}?tab=${t.key}`}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-[0.97] ${
              tab === t.key
                ? "bg-[#0b7a43] text-white shadow-md shadow-green-900/20"
                : "border border-neutral-200 bg-white text-neutral-500"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <div className="mt-5">
        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { emoji: "🗺️", value: String(fields.length), label: "Fields" },
                { emoji: "🌱", value: String(activeCrops), label: "Active crops" },
                { emoji: "✅", value: String(pendingTasks.length), label: "Pending tasks" },
                { emoji: "💰", value: formatNairaShort(seasonExpenses + seasonActivityCosts), label: `${year} costs` },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-[1.75rem] bg-white p-4 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)]"
                >
                  <p className="text-2xl">{s.emoji}</p>
                  <p className="mt-1 text-2xl font-extrabold tracking-tight text-[#0b7a43]">
                    {s.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-neutral-500">{s.label}</p>
                </div>
              ))}
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
                  Upcoming tasks
                </h2>
                <Link
                  href={`${baseHref}?tab=tasks`}
                  className="text-sm font-bold text-[#0b7a43]"
                >
                  View all →
                </Link>
              </div>
              <div className="mt-3 space-y-2">
                {upcomingTasks.length === 0 ? (
                  <Card className="py-6 text-center">
                    <p className="text-sm font-bold text-neutral-600">
                      No tasks due in the next 7 days 🎉
                    </p>
                  </Card>
                ) : (
                  upcomingTasks.slice(0, 5).map((t) => (
                    <TaskRow key={t.id} task={t} farmId={farm.id} />
                  ))
                )}
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-extrabold tracking-tight text-neutral-900">
                  Recent activities
                </h2>
                <Link
                  href={`${baseHref}?tab=activities`}
                  className="text-sm font-bold text-[#0b7a43]"
                >
                  View all →
                </Link>
              </div>
              <div className="mt-3">
                {recentActivities.length === 0 ? (
                  <EmptyState
                    emoji="🧑‍🌾"
                    title="No activities logged yet"
                    body="Log irrigation, fertilizer, pest control and more from the Activities tab."
                  />
                ) : (
                  <Card className="!p-0 overflow-hidden">
                    {recentActivities.map((a, i) => (
                      <div
                        key={a.id}
                        className={`flex items-center gap-3 px-5 py-3.5 ${
                          i > 0 ? "border-t border-neutral-100" : ""
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-700/10 text-xl">
                          {ACTIVITY_TYPE_EMOJI[a.type] ?? "📝"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-bold text-neutral-900">
                            {ACTIVITY_TYPE_LABELS[a.type] ?? a.type}
                          </p>
                          <p className="truncate text-xs text-neutral-500">
                            {formatDate(a.activity_date)}
                            {a.details ? ` · ${a.details}` : ""}
                          </p>
                        </div>
                        {Number(a.cost_kobo) > 0 && (
                          <span className="shrink-0 text-sm font-extrabold text-[#0b7a43]">
                            {formatNaira(a.cost_kobo)}
                          </span>
                        )}
                      </div>
                    ))}
                  </Card>
                )}
              </div>
            </div>

            <FarmSettings farm={farm} />
          </div>
        )}

        {tab === "fields" && <FieldsManager farmId={farm.id} fields={fields} />}

        {tab === "crops" && (
          <CropsManager farmId={farm.id} crops={crops} fields={fields} />
        )}

        {tab === "activities" && (
          <ActivitiesManager farmId={farm.id} activities={activities} />
        )}

        {tab === "tasks" && <TasksManager farmId={farm.id} tasks={tasks} />}

        {tab === "harvests" && (
          <HarvestsManager farmId={farm.id} harvests={harvests} />
        )}

        {tab === "expenses" && (
          <ExpensesManager farmId={farm.id} expenses={expenses} />
        )}

        {tab === "equipment" && (
          <EquipmentManager farmId={farm.id} equipment={equipment} />
        )}

        {tab === "calendar" && (
          <CalendarGrid
            farmId={farm.id}
            monthParam={searchParams?.month}
            tasks={tasks}
            activities={activities}
            harvests={harvests}
            crops={crops}
          />
        )}

        {tab === "report" && <ReportView farmId={farm.id} farmName={farm.name} />}
      </div>
    </AsPage>
  );
}
