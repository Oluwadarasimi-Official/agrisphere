import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { koboToNaira } from "@/lib/money";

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

function csvCell(v: string | number): string {
  return `"${String(v).replace(/"/g, '""')}"`;
}

function naira(kobo: number): string {
  return koboToNaira(kobo).toFixed(2);
}

/**
 * GET /api/trader/reports/export?biz=&from=&to=
 * Downloads a CSV of every sale line in the period:
 * Sale No, Date, Customer, Item, Qty, Unit, Unit Price (₦), Line Total (₦),
 * Unit Cost (₦), Line Cost (₦). Any member can read.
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

    const { data, error } = await ctx.supabase
      .from("as_sale_items")
      .select(
        "qty,unit_price_kobo,line_total_kobo,unit_cost_kobo,line_cost_kobo," +
          "as_sales!inner(business_id,sale_number,created_at,customer_name)," +
          "as_inventory_items(name,unit)"
      )
      .eq("as_sales.business_id", businessId)
      .gte("as_sales.created_at", `${from}T00:00:00.000Z`)
      .lt("as_sales.created_at", `${addDays(to, 1)}T00:00:00.000Z`)
      .order("created_at", { foreignTable: "as_sales", ascending: true })
      .limit(5000);
    if (error) throw error;

    const rows = ((data ?? []) as unknown) as {
      qty: string;
      unit_price_kobo: number;
      line_total_kobo: number;
      unit_cost_kobo: number;
      line_cost_kobo: number;
      as_sales: { sale_number: string; created_at: string; customer_name: string | null };
      as_inventory_items: { name: string; unit: string } | null;
    }[];

    const header = [
      "Sale No",
      "Date",
      "Customer",
      "Item",
      "Qty",
      "Unit",
      "Unit Price (₦)",
      "Line Total (₦)",
      "Unit Cost (₦)",
      "Line Cost (₦)",
    ].map(csvCell).join(",");

    const lines = rows.map((r) =>
      [
        csvCell(r.as_sales.sale_number),
        csvCell(r.as_sales.created_at.slice(0, 10)),
        csvCell(r.as_sales.customer_name ?? ""),
        csvCell(r.as_inventory_items?.name ?? ""),
        csvCell(Number(r.qty)),
        csvCell(r.as_inventory_items?.unit ?? ""),
        csvCell(naira(Number(r.unit_price_kobo))),
        csvCell(naira(Number(r.line_total_kobo))),
        csvCell(naira(Number(r.unit_cost_kobo))),
        csvCell(naira(Number(r.line_cost_kobo))),
      ].join(",")
    );

    const csv = "\uFEFF" + [header, ...lines].join("\r\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="agrisphere-sales-${from}-to-${to}.csv"`,
      },
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}
