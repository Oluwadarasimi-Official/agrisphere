import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm } from "../../_lib";

interface CategoryRow {
  category: string;
  total_kobo: number;
  count: number;
}

interface CropRow {
  crop: string;
  unit: string;
  quantity: number;
  revenue_kobo: number;
  count: number;
}

/** Map → sorted array without downlevelIteration-dependent spread. */
function categoryRows(byCategory: Map<string, { total_kobo: number; count: number }>): CategoryRow[] {
  const rows: CategoryRow[] = [];
  byCategory.forEach((v, category) => rows.push({ category, ...v }));
  return rows.sort((a, b) => b.total_kobo - a.total_kobo);
}

function cropRows(byCrop: Map<string, CropRow>): CropRow[] {
  const rows: CropRow[] = [];
  byCrop.forEach((v) => rows.push(v));
  return rows.sort((a, b) => b.revenue_kobo - a.revenue_kobo);
}

/**
 * GET /api/farms/[id]/report?year=2026 — season/year totals:
 * expenses by category, harvest quantity + revenue per crop,
 * activity costs, and net = revenue − (expenses + activity costs).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const rawYear = req.nextUrl.searchParams.get("year");
    const year = rawYear ? parseInt(rawYear, 10) : new Date().getFullYear();
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      throw new Error("Invalid year");
    }
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;

    const [
      { data: expenses, error: expErr },
      { data: activities, error: actErr },
      { data: harvests, error: harvErr },
    ] = await Promise.all([
      ctx.supabase
        .from("as_farm_expenses")
        .select("category, amount_kobo")
        .eq("farm_id", farm.id)
        .gte("expense_date", start)
        .lte("expense_date", end),
      ctx.supabase
        .from("as_farm_activities")
        .select("cost_kobo")
        .eq("farm_id", farm.id)
        .gte("activity_date", start)
        .lte("activity_date", end),
      ctx.supabase
        .from("as_harvests")
        .select("crop, unit, quantity, revenue_kobo")
        .eq("farm_id", farm.id)
        .gte("harvest_date", start)
        .lte("harvest_date", end),
    ]);
    if (expErr) throw expErr;
    if (actErr) throw actErr;
    if (harvErr) throw harvErr;

    // Expenses by category
    const byCategory = new Map<string, { total_kobo: number; count: number }>();
    let expensesTotal = 0;
    for (const e of (expenses ?? []) as { category: string; amount_kobo: number }[]) {
      const k = Number(e.amount_kobo) || 0;
      expensesTotal += k;
      const cur = byCategory.get(e.category) ?? { total_kobo: 0, count: 0 };
      cur.total_kobo += k;
      cur.count += 1;
      byCategory.set(e.category, cur);
    }

    // Activity costs
    let activityCosts = 0;
    for (const a of (activities ?? []) as { cost_kobo: number }[]) {
      activityCosts += Number(a.cost_kobo) || 0;
    }

    // Harvests by crop+unit
    const byCrop = new Map<string, { crop: string; unit: string; quantity: number; revenue_kobo: number; count: number }>();
    let harvestRevenue = 0;
    for (const h of (harvests ?? []) as {
      crop: string;
      unit: string;
      quantity: number;
      revenue_kobo: number;
    }[]) {
      const rev = Number(h.revenue_kobo) || 0;
      harvestRevenue += rev;
      const key = `${h.crop}||${h.unit}`;
      const cur = byCrop.get(key) ?? {
        crop: h.crop,
        unit: h.unit,
        quantity: 0,
        revenue_kobo: 0,
        count: 0,
      };
      cur.quantity += Number(h.quantity) || 0;
      cur.revenue_kobo += rev;
      cur.count += 1;
      byCrop.set(key, cur);
    }

    const totalCosts = expensesTotal + activityCosts;

    return NextResponse.json({
      year,
      farm: { id: farm.id, name: farm.name },
      expenses: {
        total_kobo: expensesTotal,
        count: (expenses ?? []).length,
        by_category: categoryRows(byCategory),
      },
      activities: {
        total_cost_kobo: activityCosts,
        count: (activities ?? []).length,
      },
      harvests: {
        total_revenue_kobo: harvestRevenue,
        count: (harvests ?? []).length,
        by_crop: cropRows(byCrop),
      },
      totals: {
        revenue_kobo: harvestRevenue,
        expenses_kobo: expensesTotal,
        activity_costs_kobo: activityCosts,
        costs_kobo: totalCosts,
        net_kobo: harvestRevenue - totalCosts,
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
