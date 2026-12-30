/** Farm management domain types (as_farms, as_fields, …). */

export interface Farm {
  id: string;
  owner_id: string;
  name: string;
  location: string | null;
  size_hectares: number | null;
  created_at: string;
}

export interface FarmSummary extends Farm {
  field_count: number;
  active_crop_count: number;
}

export interface Field {
  id: string;
  farm_id: string;
  name: string;
  size_hectares: number | null;
  soil_type: string | null;
}

export type CropStatus = "planned" | "planted" | "growing" | "harvested" | "failed";

export interface CropPlan {
  id: string;
  farm_id: string;
  field_id: string | null;
  crop: string;
  variety: string | null;
  planting_date: string | null;
  expected_harvest_date: string | null;
  status: CropStatus;
  field_name?: string | null;
}

export type ActivityType =
  | "irrigation"
  | "fertilizer"
  | "pest_control"
  | "planting"
  | "harvest"
  | "other";

export interface FarmActivity {
  id: string;
  farm_id: string;
  type: ActivityType;
  activity_date: string;
  details: string | null;
  cost_kobo: number;
}

export interface FarmTask {
  id: string;
  farm_id: string;
  title: string;
  due_date: string | null;
  status: "pending" | "done";
  created_at: string;
  farm_name?: string | null;
}

export interface Harvest {
  id: string;
  farm_id: string;
  crop: string;
  harvest_date: string;
  quantity: number;
  unit: string;
  revenue_kobo: number;
}

export interface FarmExpense {
  id: string;
  farm_id: string;
  category: string;
  amount_kobo: number;
  expense_date: string;
  note: string | null;
}

export type EquipmentStatus = "working" | "maintenance" | "broken";

export interface Equipment {
  id: string;
  farm_id: string;
  name: string;
  status: EquipmentStatus;
}

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  irrigation: "Irrigation",
  fertilizer: "Fertilizer",
  pest_control: "Pest control",
  planting: "Planting",
  harvest: "Harvest",
  other: "Other",
};

export const ACTIVITY_TYPE_EMOJI: Record<ActivityType, string> = {
  irrigation: "💧",
  fertilizer: "🧪",
  pest_control: "🐛",
  planting: "🌱",
  harvest: "🌾",
  other: "📝",
};

export const CROP_STATUS_LABELS: Record<CropStatus, string> = {
  planned: "Planned",
  planted: "Planted",
  growing: "Growing",
  harvested: "Harvested",
  failed: "Failed",
};

export const EQUIPMENT_STATUS_EMOJI: Record<EquipmentStatus, string> = {
  working: "🟢",
  maintenance: "🟡",
  broken: "🔴",
};

/** Format a YYYY-MM-DD date as e.g. "9 Oct 2026". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Human-friendly due-date label for a YYYY-MM-DD date. */
export function dueLabel(iso: string | null | undefined): string {
  if (!iso) return "No due date";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(`${iso}T00:00:00`);
  const diff = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  if (diff === 0) return "Due today";
  if (diff === 1) return "Due tomorrow";
  if (diff > 1 && diff <= 7) return `Due in ${diff} days`;
  if (diff < 0) return `Overdue by ${Math.abs(diff)} day${Math.abs(diff) === 1 ? "" : "s"}`;
  return formatDate(iso);
}
