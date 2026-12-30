import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import {
  getOwnedFarm,
  parseText,
  parseDate,
  isWithinDays,
  notifyTaskDueSoon,
} from "../../_lib";

const TASK_SELECT = "id, farm_id, title, due_date, status, created_at";

/**
 * GET /api/farms/[id]/tasks — tasks, pending first then by due date.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { data, error } = await ctx.supabase
      .from("as_farm_tasks")
      .select(TASK_SELECT)
      .eq("farm_id", farm.id)
      .order("status", { ascending: true })
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(200);
    if (error) throw error;

    return NextResponse.json({ tasks: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/tasks — add a task.
 * Body: { title (required), due_date? }
 * Creates an in-app reminder when due_date is within 3 days.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const title = parseText(body.title, "Task", { required: true, max: 240 });
    const due_date = parseDate(body.due_date, "Due date");

    const { data, error } = await ctx.supabase
      .from("as_farm_tasks")
      .insert({
        farm_id: farm.id,
        title,
        due_date: due_date ?? null,
        status: "pending",
      })
      .select(TASK_SELECT)
      .single();
    if (error) throw error;

    if (due_date && isWithinDays(due_date, 3)) {
      await notifyTaskDueSoon(ctx, farm, title as string, due_date);
    }

    return NextResponse.json({ task: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
