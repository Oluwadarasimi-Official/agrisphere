import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { assertKobo } from "@/lib/money";
import { writeAuditLog } from "@/lib/traderFinance";

const EXPENSE_CATEGORIES = [
  "transport",
  "labour",
  "rent",
  "utilities",
  "packaging",
  "other",
] as const;

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

function isDate(s: unknown): s is string {
  return (
    typeof s === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s))
  );
}

/**
 * GET /api/trader/expenses?biz=&category=&from=&to=
 * Expense list with optional category + date filters. Any member can read.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);

    const sp = req.nextUrl.searchParams;
    const category = sp.get("category");
    const from = sp.get("from");
    const to = sp.get("to");

    let q = ctx.supabase
      .from("as_expenses")
      .select("id,category,description,amount_kobo,expense_date,created_at")
      .eq("business_id", businessId);

    if (category && EXPENSE_CATEGORIES.includes(category as (typeof EXPENSE_CATEGORIES)[number])) {
      q = q.eq("category", category);
    }
    if (isDate(from)) q = q.gte("expense_date", from);
    if (isDate(to)) q = q.lte("expense_date", to);

    const { data, error } = await q
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;

    const total = (data ?? []).reduce(
      (s: number, r: { amount_kobo: number }) => s + Number(r.amount_kobo),
      0
    );
    return NextResponse.json({ expenses: data ?? [], totalKobo: total });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * POST /api/trader/expenses?biz=
 * Body: { category, description?, amountKobo, expenseDate? (YYYY-MM-DD) }
 * Roles: owner, manager.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, ["owner", "manager"]);

    const body = await req.json();
    const category = String(body.category ?? "").toLowerCase();
    if (!EXPENSE_CATEGORIES.includes(category as (typeof EXPENSE_CATEGORIES)[number])) {
      throw new Error("Invalid category");
    }
    const amountKobo = Number(body.amountKobo);
    assertKobo(amountKobo);
    if (amountKobo <= 0) throw new Error("Amount must be greater than zero");
    const expenseDate = body.expenseDate;
    if (expenseDate !== undefined && !isDate(expenseDate)) {
      throw new Error("Invalid date (use YYYY-MM-DD)");
    }

    const { data, error } = await ctx.supabase
      .from("as_expenses")
      .insert({
        business_id: businessId,
        category,
        description: body.description?.trim() || null,
        amount_kobo: amountKobo,
        expense_date: expenseDate ?? new Date().toISOString().slice(0, 10),
        created_by: ctx.userId,
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(error?.message ?? "Could not save expense");

    return NextResponse.json({ expenseId: data.id });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * DELETE /api/trader/expenses?biz=&id=
 * Roles: owner, manager. Writes an audit row (actor_id = user).
 */
export async function DELETE(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, ["owner", "manager"]);

    const id = req.nextUrl.searchParams.get("id");
    if (!id) throw new Error("Missing expense id");

    const { data: row } = await ctx.supabase
      .from("as_expenses")
      .select("id,category,amount_kobo,expense_date")
      .eq("id", id)
      .eq("business_id", businessId)
      .single();
    if (!row) throw new Error("Expense not found");

    const { error } = await ctx.supabase
      .from("as_expenses")
      .delete()
      .eq("id", id)
      .eq("business_id", businessId);
    if (error) throw error;

    await writeAuditLog(ctx.supabase, {
      businessId,
      actorId: ctx.userId,
      action: "expense_deleted",
      entityType: "expense",
      entityId: id,
      details: {
        category: row.category,
        amount_kobo: row.amount_kobo,
        expense_date: row.expense_date,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
