import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { getOwnedFarm, getFarmChild, parseEnum } from "../../../_lib";

const TASK_STATUSES = ["pending", "done"] as const;

/**
 * PATCH /api/farms/[id]/tasks/[taskId] — toggle / set status.
 * Body: { status: "pending" | "done" } or { done: boolean }
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; taskId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const task = await getFarmChild(ctx, "as_farm_tasks", params.taskId, farm.id, "Task");
    const body = (await req.json()) as Record<string, unknown>;

    let status = parseEnum(body.status, TASK_STATUSES, "Status");
    if (status === undefined && body.done !== undefined) {
      status = body.done ? "done" : "pending";
    }
    if (status === undefined) throw new Error("Provide status or done");

    const { error } = await ctx.supabase
      .from("as_farm_tasks")
      .update({ status })
      .eq("id", task.id);
    if (error) throw error;

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/tasks/[taskId] — delete a task.
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; taskId: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const task = await getFarmChild(ctx, "as_farm_tasks", params.taskId, farm.id, "Task");

    const { error } = await ctx.supabase
      .from("as_farm_tasks")
      .delete()
      .eq("id", task.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
