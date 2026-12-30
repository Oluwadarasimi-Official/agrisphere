import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

interface DebtRow {
  id: string;
  party_type: "customer" | "supplier";
  customer_id: string | null;
  supplier_id: string | null;
  sale_id: string | null;
  purchase_id: string | null;
  amount_kobo: number;
  balance_kobo: number;
  status: string;
  due_date: string | null;
  created_at: string;
  as_customers: { name: string } | null;
  as_suppliers: { name: string } | null;
  as_sales: { sale_number: string; customer_name: string | null } | null;
}

interface SaleRow {
  id: string;
  sale_number: string;
  customer_id: string | null;
  customer_name: string | null;
  net_kobo: number;
  amount_paid_kobo: number;
  payment_status: string;
  created_at: string;
}

/**
 * GET /api/trader/debts?biz=
 * Debt dashboard data: explicit as_debts rows (customer + supplier) PLUS
 * credit/partial sales that have no debt row yet (computed from as_sales
 * where payment_status in ('partial','credit') and amount_paid < net).
 * Any member can read. The payments API auto-creates the debt row on the
 * first payment for those "orphan" sales.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);

    const { data: debtData, error: debtErr } = await ctx.supabase
      .from("as_debts")
      .select(
        "id,party_type,customer_id,supplier_id,sale_id,purchase_id,amount_kobo,balance_kobo,status,due_date,created_at," +
          "as_customers(name),as_suppliers(name),as_sales(sale_number,customer_name)"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(500);
    if (debtErr) throw debtErr;

    const debts = ((debtData ?? []) as unknown as DebtRow[]).map((d) => ({
      id: d.id,
      kind: "debt" as const,
      partyType: d.party_type,
      partyName:
        d.party_type === "customer"
          ? d.as_customers?.name ?? d.as_sales?.customer_name ?? "Customer"
          : d.as_suppliers?.name ?? "Supplier",
      customerId: d.customer_id,
      supplierId: d.supplier_id,
      saleId: d.sale_id,
      purchaseId: d.purchase_id,
      saleNumber: d.as_sales?.sale_number ?? null,
      amountKobo: Number(d.amount_kobo),
      balanceKobo: Number(d.balance_kobo),
      status: d.status,
      dueDate: d.due_date,
      createdAt: d.created_at,
    }));

    // Credit/partial sales with no debt row yet.
    const saleIdsWithDebt = new Set(
      debts.filter((d) => d.saleId).map((d) => d.saleId as string)
    );
    const { data: saleData, error: saleErr } = await ctx.supabase
      .from("as_sales")
      .select(
        "id,sale_number,customer_id,customer_name,net_kobo,amount_paid_kobo,payment_status,created_at"
      )
      .eq("business_id", businessId)
      .in("payment_status", ["partial", "credit"])
      .order("created_at", { ascending: false })
      .limit(200);
    if (saleErr) throw saleErr;

    const orphans = ((saleData ?? []) as unknown as SaleRow[])
      .filter((s) => !saleIdsWithDebt.has(s.id))
      .filter((s) => Number(s.amount_paid_kobo) < Number(s.net_kobo))
      .map((s) => {
        const amount = Number(s.net_kobo);
        const paid = Number(s.amount_paid_kobo);
        return {
          id: `sale-${s.id}`,
          kind: "orphan_sale" as const,
          partyType: "customer" as const,
          partyName: s.customer_name ?? "Customer",
          customerId: s.customer_id,
          supplierId: null as string | null,
          saleId: s.id,
          purchaseId: null as string | null,
          saleNumber: s.sale_number,
          amountKobo: amount,
          balanceKobo: amount - paid,
          status: s.payment_status,
          dueDate: null as string | null,
          createdAt: s.created_at,
        };
      });

    const customerOwedKobo =
      debts
        .filter((d) => d.partyType === "customer" && d.status !== "settled")
        .reduce((s, d) => s + d.balanceKobo, 0) +
      orphans.reduce((s, o) => s + o.balanceKobo, 0);
    const supplierOwedKobo = debts
      .filter((d) => d.partyType === "supplier" && d.status !== "settled")
      .reduce((s, d) => s + d.balanceKobo, 0);

    return NextResponse.json({
      debts,
      orphanSales: orphans,
      totals: { customerOwedKobo, supplierOwedKobo },
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}
