import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import {
  getOwnedFarm,
  getFarmChild,
  parseText,
  parseDate,
  parseMoney,
} from "../../_lib";

const EXPENSE_SELECT = "id, farm_id, category, amount_kobo, expense_date, note";

/**
 * GET /api/farms/[id]/expenses — expenses, newest first.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);

    const { data, error } = await ctx.supabase
      .from("as_farm_expenses")
      .select(EXPENSE_SELECT)
      .eq("farm_id", farm.id)
      .order("expense_date", { ascending: false })
      .limit(200);
    if (error) throw error;

    return NextResponse.json({ expenses: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/farms/[id]/expenses — record an expense.
 * Body: { category (required), amount_naira (required, converted server-side), expense_date?, note? }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const body = (await req.json()) as Record<string, unknown>;

    const category = parseText(body.category, "Category", { required: true, max: 120 });
    const amount_kobo = parseMoney(body, "amount_naira", "amount_kobo", {
      required: true,
      allowZero: false,
    });
    const expense_date =
      parseDate(body.expense_date, "Expense date") ??
      new Date().toISOString().slice(0, 10);
    const note = parseText(body.note, "Note", { max: 1000 });

    const { data, error } = await ctx.supabase
      .from("as_farm_expenses")
      .insert({
        farm_id: farm.id,
        category,
        amount_kobo,
        expense_date,
        note: note ?? null,
      })
      .select(EXPENSE_SELECT)
      .single();
    if (error) throw error;

    return NextResponse.json({ expense: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * DELETE /api/farms/[id]/expenses?id=<expenseId> — delete an expense.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const farm = await getOwnedFarm(ctx, params.id);
    const expenseId = req.nextUrl.searchParams.get("id") ?? "";
    const expense = await getFarmChild(ctx, "as_farm_expenses", expenseId, farm.id, "Expense");

    const { error } = await ctx.supabase
      .from("as_farm_expenses")
      .delete()
      .eq("id", expense.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
