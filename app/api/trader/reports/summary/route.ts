import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { calcProfitLoss, inventoryValuationKobo } from "@/lib/finance";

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

function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * GET /api/trader/reports/summary?biz=&from=&to=
 * Full server-computed P&L for the period (all money in kobo):
 * gross sales, discounts, returns, net sales, COGS (FIFO line costs minus
 * restocked return costs), gross profit, expenses, net profit/loss via
 * calcProfitLoss — plus daily sales, best sellers, expenses by category,
 * inventory valuation and debt totals. Any member can read.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);

    const sp = req.nextUrl.searchParams;
    const today = new Date().toISOString().slice(0, 10);
    const from = isDate(sp.get("from"))
      ? (sp.get("from") as string)
      : today.slice(0, 8) + "01";
    const to = isDate(sp.get("to")) ? (sp.get("to") as string) : today;
    if (from > to) throw new Error("Invalid period: from is after to");

    const fromT = `${from}T00:00:00.000Z`;
    const toExclusive = `${addDays(to, 1)}T00:00:00.000Z`;

    // ---- sales in period ----
    const { data: sales, error: salesErr } = await ctx.supabase
      .from("as_sales")
      .select("id,gross_kobo,discount_kobo,net_kobo,created_at")
      .eq("business_id", businessId)
      .gte("created_at", fromT)
      .lt("created_at", toExclusive);
    if (salesErr) throw salesErr;
    const saleRows = (sales ?? []) as {
      id: string;
      gross_kobo: number;
      discount_kobo: number;
      net_kobo: number;
      created_at: string;
    }[];
    const saleIds = saleRows.map((s) => s.id);

    // ---- sale items (COGS + best sellers) ----
    let saleItems: {
      sale_id: string;
      item_id: string;
      qty: string;
      line_total_kobo: number;
      line_cost_kobo: number;
      as_inventory_items: { name: string; unit: string } | null;
    }[] = [];
    if (saleIds.length > 0) {
      const { data, error } = await ctx.supabase
        .from("as_sale_items")
        .select(
          "sale_id,item_id,qty,line_total_kobo,line_cost_kobo,as_inventory_items(name,unit)"
        )
        .in("sale_id", saleIds);
      if (error) throw error;
      saleItems = ((data ?? []) as unknown) as typeof saleItems;
    }

    // ---- returns in period (+ restocked return costs) ----
    const { data: returnsData, error: retErr } = await ctx.supabase
      .from("as_returns")
      .select("id,total_refund_kobo")
      .eq("business_id", businessId)
      .gte("created_at", fromT)
      .lt("created_at", toExclusive);
    if (retErr) throw retErr;
    const returnRows = (returnsData ?? []) as {
      id: string;
      total_refund_kobo: number;
    }[];
    const returnIds = returnRows.map((r) => r.id);

    let returnItems: {
      return_id: string;
      qty: string;
      restock: boolean;
      as_sale_items: { unit_cost_kobo: number } | null;
    }[] = [];
    if (returnIds.length > 0) {
      const { data, error } = await ctx.supabase
        .from("as_return_items")
        .select("return_id,qty,restock,as_sale_items(unit_cost_kobo)")
        .in("return_id", returnIds);
      if (error) throw error;
      returnItems = ((data ?? []) as unknown) as typeof returnItems;
    }

    // ---- expenses in period ----
    const { data: expensesData, error: expErr } = await ctx.supabase
      .from("as_expenses")
      .select("category,amount_kobo")
      .eq("business_id", businessId)
      .gte("expense_date", from)
      .lte("expense_date", to);
    if (expErr) throw expErr;
    const expenseRows = (expensesData ?? []) as {
      category: string;
      amount_kobo: number;
    }[];

    // ---- inventory valuation (current, not period-bound) ----
    const { data: batchData, error: batchErr } = await ctx.supabase
      .from("as_inventory_batches")
      .select("id,remaining_qty,remaining_cost_kobo")
      .eq("business_id", businessId);
    if (batchErr) throw batchErr;
    const valuationKobo = inventoryValuationKobo(
      ((batchData ?? []) as {
        id: string;
        remaining_qty: string;
        remaining_cost_kobo: number;
      }[]).map((b) => ({
        id: b.id,
        remainingQty: Number(b.remaining_qty),
        remainingCostKobo: Number(b.remaining_cost_kobo),
      }))
    );

    // ---- debt totals (explicit rows + orphan credit sales) ----
    const { data: debtData, error: debtErr } = await ctx.supabase
      .from("as_debts")
      .select("party_type,balance_kobo,status")
      .eq("business_id", businessId)
      .neq("status", "settled");
    if (debtErr) throw debtErr;
    const debtRows = (debtData ?? []) as {
      party_type: string;
      balance_kobo: number;
    }[];

    // Credit/partial sales WITHOUT a debt row (avoid double-counting sales
    // that already have one).
    const { data: debtSaleIds, error: dsErr } = await ctx.supabase
      .from("as_debts")
      .select("sale_id")
      .eq("business_id", businessId)
      .not("sale_id", "is", null);
    if (dsErr) throw dsErr;
    const salesWithDebt = new Set(
      ((debtSaleIds ?? []) as { sale_id: string }[]).map((d) => d.sale_id)
    );

    const { data: orphanData, error: orphanErr } = await ctx.supabase
      .from("as_sales")
      .select("id,net_kobo,amount_paid_kobo")
      .eq("business_id", businessId)
      .in("payment_status", ["partial", "credit"]);
    if (orphanErr) throw orphanErr;
    const orphanRows = (
      (orphanData ?? []) as {
        id: string;
        net_kobo: number;
        amount_paid_kobo: number;
      }[]
    ).filter((s) => !salesWithDebt.has(s.id));

    // ---- compute ----
    const grossSalesKobo = saleRows.reduce((s, r) => s + Number(r.gross_kobo), 0);
    const discountsKobo = saleRows.reduce((s, r) => s + Number(r.discount_kobo), 0);
    const returnsKobo = returnRows.reduce(
      (s, r) => s + Number(r.total_refund_kobo),
      0
    );
    const cogsKobo = saleItems.reduce((s, i) => s + Number(i.line_cost_kobo), 0);
    const returnsCogsKobo = returnItems
      .filter((i) => i.restock)
      .reduce(
        (s, i) =>
          s + Math.round(Number(i.qty) * Number(i.as_sale_items?.unit_cost_kobo ?? 0)),
        0
      );
    const expensesKobo = expenseRows.reduce(
      (s, r) => s + Number(r.amount_kobo),
      0
    );

    const pnl = calcProfitLoss({
      grossSalesKobo,
      discountsKobo,
      returnsKobo,
      cogsKobo,
      returnsCogsKobo,
      expensesKobo,
    });

    // daily sales series (fill every day in range)
    const byDay = new Map<string, { gross: number; net: number }>();
    for (const s of saleRows) {
      const day = s.created_at.slice(0, 10);
      const cur = byDay.get(day) ?? { gross: 0, net: 0 };
      cur.gross += Number(s.gross_kobo);
      cur.net += Number(s.net_kobo);
      byDay.set(day, cur);
    }
    const dailySales: { date: string; grossKobo: number; netKobo: number }[] = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      const cur = byDay.get(d) ?? { gross: 0, net: 0 };
      dailySales.push({ date: d, grossKobo: cur.gross, netKobo: cur.net });
    }

    // best sellers by revenue
    const byItem = new Map<
      string,
      { name: string; unit: string; qty: number; revenue: number }
    >();
    for (const i of saleItems) {
      const cur = byItem.get(i.item_id) ?? {
        name: i.as_inventory_items?.name ?? "Item",
        unit: i.as_inventory_items?.unit ?? "item",
        qty: 0,
        revenue: 0,
      };
      cur.qty += Number(i.qty);
      cur.revenue += Number(i.line_total_kobo);
      byItem.set(i.item_id, cur);
    }
    const bestSellers = Array.from(byItem.entries())
      .map(([itemId, v]) => ({ itemId, ...v, revenueKobo: v.revenue }))
      .sort((a, b) => b.revenueKobo - a.revenueKobo)
      .slice(0, 10);

    // expenses by category
    const byCat = new Map<string, number>();
    for (const e of expenseRows) {
      byCat.set(e.category, (byCat.get(e.category) ?? 0) + Number(e.amount_kobo));
    }
    const expensesByCategory = Array.from(byCat.entries())
      .map(([category, amountKobo]) => ({ category, amountKobo }))
      .sort((a, b) => b.amountKobo - a.amountKobo);

    const customerDebtKobo = debtRows
      .filter((d) => d.party_type === "customer")
      .reduce((s, d) => s + Number(d.balance_kobo), 0);
    const supplierDebtKobo = debtRows
      .filter((d) => d.party_type === "supplier")
      .reduce((s, d) => s + Number(d.balance_kobo), 0);
    const orphanCustomerKobo = orphanRows
      .filter((s) => Number(s.amount_paid_kobo) < Number(s.net_kobo))
      .reduce(
        (sum, s) => sum + (Number(s.net_kobo) - Number(s.amount_paid_kobo)),
        0
      );
    return NextResponse.json({
      period: { from, to },
      pnl,
      dailySales,
      bestSellers,
      expensesByCategory,
      inventoryValuationKobo: valuationKobo,
      debts: {
        customerKobo: customerDebtKobo + orphanCustomerKobo,
        supplierKobo: supplierDebtKobo,
      },
      counts: {
        sales: saleRows.length,
        returns: returnRows.length,
        expenses: expenseRows.length,
      },
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}
