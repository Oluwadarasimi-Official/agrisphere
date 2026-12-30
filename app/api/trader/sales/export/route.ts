import { NextRequest } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { koboToNaira } from "@/lib/money";

/**
 * GET /api/trader/sales/export?biz=&from=&to= → CSV download of sales.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const sp = req.nextUrl.searchParams;
    const businessId = sp.get("biz");
    if (!businessId) throw new Error("Missing ?biz= business id");
    await requireBusinessMember(ctx, businessId);

    const from = sp.get("from");
    const to = sp.get("to");

    let query = ctx.supabase
      .from("as_sales")
      .select(
        "sale_number, created_at, customer_name, gross_kobo, discount_kobo, net_kobo, amount_paid_kobo, payment_status, payment_method"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(2000);
    if (from) query = query.gte("created_at", `${from}T00:00:00`);
    if (to) query = query.lte("created_at", `${to}T23:59:59`);

    const { data, error } = await query;
    if (error) throw error;

    const esc = (v: string | null | undefined) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = [
      "sale_number",
      "date",
      "customer",
      "gross_naira",
      "discount_naira",
      "net_naira",
      "paid_naira",
      "balance_naira",
      "payment_status",
      "payment_method",
    ].join(",");

    const rows = (data ?? []).map((s) => {
      const gross = Number(s.gross_kobo);
      const discount = Number(s.discount_kobo);
      const net = Number(s.net_kobo);
      const paid = Number(s.amount_paid_kobo);
      return [
        esc(s.sale_number as string),
        esc(new Date(s.created_at as string).toISOString()),
        esc(s.customer_name as string | null),
        koboToNaira(gross).toFixed(2),
        koboToNaira(discount).toFixed(2),
        koboToNaira(net).toFixed(2),
        koboToNaira(paid).toFixed(2),
        koboToNaira(net - paid).toFixed(2),
        esc(s.payment_status as string),
        esc(s.payment_method as string | null),
      ].join(",");
    });

    const csv = [header, ...rows].join("\r\n");
    const fname = `sales-${from ?? "all"}-to-${to ?? "all"}.csv`;

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fname}"`,
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
