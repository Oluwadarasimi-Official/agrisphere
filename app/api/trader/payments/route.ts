import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { paymentStatusFor } from "@/lib/finance";
import { debtStatusFor, writeAuditLog } from "@/lib/traderFinance";

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

const METHODS = ["cash", "bank_transfer", "card", "mobile_money"];

/**
 * POST /api/trader/payments?biz=
 * Body: { debtId?, saleId?, purchaseId?, amountKobo, method, direction, reference? }
 * Exactly one of debtId / saleId / purchaseId is required.
 *
 * Applies the payment to the debt (reduces balance_kobo, updates status) and,
 * when linked to a sale/purchase, bumps its amount_paid_kobo and payment
 * status. Credit/partial sales without a debt row get one created on the
 * first payment. Roles: owner, manager, cashier.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, ["owner", "manager", "cashier"]);

    const body = await req.json();
    const { debtId, saleId, purchaseId } = body;
    const targets = [debtId, saleId, purchaseId].filter(Boolean);
    if (targets.length !== 1) {
      throw new Error("Provide exactly one of debtId, saleId, purchaseId");
    }

    const amountKobo = Number(body.amountKobo);
    if (!Number.isInteger(amountKobo) || amountKobo <= 0) {
      throw new Error("Amount must be a positive integer number of kobo");
    }
    const method = String(body.method ?? "");
    if (!METHODS.includes(method)) throw new Error("Invalid payment method");
    const direction = String(body.direction ?? "");
    if (direction !== "in" && direction !== "out") {
      throw new Error("Direction must be 'in' or 'out'");
    }

    // --- resolve (or auto-create) the debt row ---
    type DebtRec = {
      id: string;
      party_type: "customer" | "supplier";
      customer_id: string | null;
      supplier_id: string | null;
      sale_id: string | null;
      purchase_id: string | null;
      amount_kobo: number;
      balance_kobo: number;
      status: string;
    };
    type SaleRec = {
      id: string;
      net_kobo: number;
      amount_paid_kobo: number;
      payment_status: string;
      customer_id: string | null;
    };
    type PurchaseRec = {
      id: string;
      total_kobo: number;
      amount_paid_kobo: number;
      supplier_id: string | null;
    };
    let debt: DebtRec | null = null;
    let sale: SaleRec | null = null;
    let purchase: PurchaseRec | null = null;

    if (debtId) {
      const { data, error } = await ctx.supabase
        .from("as_debts")
        .select("id,party_type,customer_id,supplier_id,sale_id,purchase_id,amount_kobo,balance_kobo,status")
        .eq("id", debtId)
        .eq("business_id", businessId)
        .single();
      if (error || !data) throw new Error("Debt not found");
      debt = data as unknown as DebtRec;
    } else if (saleId) {
      const { data: s, error: sErr } = await ctx.supabase
        .from("as_sales")
        .select("id,net_kobo,amount_paid_kobo,payment_status,customer_id")
        .eq("id", saleId)
        .eq("business_id", businessId)
        .single();
      if (sErr || !s) throw new Error("Sale not found");
      sale = s as unknown as SaleRec;

      const { data: existing } = await ctx.supabase
        .from("as_debts")
        .select("id,party_type,customer_id,supplier_id,sale_id,purchase_id,amount_kobo,balance_kobo,status")
        .eq("sale_id", saleId)
        .eq("business_id", businessId)
        .maybeSingle();

      if (existing) {
        debt = existing as unknown as DebtRec;
      } else {
        // Auto-create the debt row for a credit/partial sale.
        const net = Number(sale.net_kobo);
        const paid = Number(sale.amount_paid_kobo);
        if (paid >= net) throw new Error("Sale is already fully paid");
        const { data: created, error: cErr } = await ctx.supabase
          .from("as_debts")
          .insert({
            business_id: businessId,
            party_type: "customer",
            customer_id: sale.customer_id,
            sale_id: saleId,
            amount_kobo: net,
            balance_kobo: net - paid,
            status: debtStatusFor(net - paid, paid),
          })
          .select("id,party_type,customer_id,supplier_id,sale_id,purchase_id,amount_kobo,balance_kobo,status")
          .single();
        if (cErr || !created) throw new Error(cErr?.message ?? "Could not create debt");
        debt = created as unknown as DebtRec;
      }
    } else {
      const { data: p, error: pErr } = await ctx.supabase
        .from("as_purchases")
        .select("id,total_kobo,amount_paid_kobo,supplier_id")
        .eq("id", purchaseId)
        .eq("business_id", businessId)
        .single();
      if (pErr || !p) throw new Error("Purchase not found");
      purchase = p as unknown as PurchaseRec;

      const { data: existing } = await ctx.supabase
        .from("as_debts")
        .select("id,party_type,customer_id,supplier_id,sale_id,purchase_id,amount_kobo,balance_kobo,status")
        .eq("purchase_id", purchaseId)
        .eq("business_id", businessId)
        .maybeSingle();

      if (existing) {
        debt = existing as unknown as DebtRec;
      } else {
        const total = Number(purchase.total_kobo);
        const paid = Number(purchase.amount_paid_kobo);
        if (paid >= total) throw new Error("Purchase is already fully paid");
        const { data: created, error: cErr } = await ctx.supabase
          .from("as_debts")
          .insert({
            business_id: businessId,
            party_type: "supplier",
            supplier_id: purchase.supplier_id,
            purchase_id: purchaseId,
            amount_kobo: total,
            balance_kobo: total - paid,
            status: debtStatusFor(total - paid, paid),
          })
          .select("id,party_type,customer_id,supplier_id,sale_id,purchase_id,amount_kobo,balance_kobo,status")
          .single();
        if (cErr || !created) throw new Error(cErr?.message ?? "Could not create debt");
        debt = created as unknown as DebtRec;
      }
    }

    if (!debt) throw new Error("Debt could not be resolved");

    // --- direction must match the debt side ---
    const expected = debt.party_type === "customer" ? "in" : "out";
    if (direction !== expected) {
      throw new Error(
        debt.party_type === "customer"
          ? "Customer debts are paid 'in' (money received)"
          : "Supplier debts are paid 'out' (money sent)"
      );
    }

    const balance = Number(debt.balance_kobo);
    if (amountKobo > balance) {
      throw new Error("Amount exceeds the outstanding balance");
    }
    const newBalance = balance - amountKobo;
    const alreadyPaid = Number(debt.amount_kobo) - balance;
    const newStatus = debtStatusFor(newBalance, alreadyPaid + amountKobo);

    // --- update debt ---
    const { error: dErr } = await ctx.supabase
      .from("as_debts")
      .update({ balance_kobo: newBalance, status: newStatus })
      .eq("id", debt.id);
    if (dErr) throw dErr;

    // --- record the payment ---
    const { error: pErr } = await ctx.supabase.from("as_payments").insert({
      business_id: businessId,
      direction,
      amount_kobo: amountKobo,
      method,
      sale_id: debt.sale_id,
      purchase_id: debt.purchase_id,
      customer_id: debt.customer_id,
      supplier_id: debt.supplier_id,
      reference: body.reference?.trim() || null,
      created_by: ctx.userId,
    });
    if (pErr) throw pErr;

    // --- update the linked sale / purchase ---
    let linkedSaleStatus: string | null = null;
    if (debt.sale_id) {
      const { data: s } = await ctx.supabase
        .from("as_sales")
        .select("id,net_kobo,amount_paid_kobo,payment_status")
        .eq("id", debt.sale_id)
        .single();
      if (s) {
        const net = Number(s.net_kobo);
        const newPaid = Number(s.amount_paid_kobo) + amountKobo;
        linkedSaleStatus =
          newPaid >= net
            ? "paid"
            : newPaid > 0
              ? s.payment_status === "credit"
                ? "credit"
                : "partial"
              : "unpaid";
        await ctx.supabase
          .from("as_sales")
          .update({ amount_paid_kobo: newPaid, payment_status: linkedSaleStatus })
          .eq("id", debt.sale_id);
      }
    }
    let linkedPurchaseStatus: string | null = null;
    if (debt.purchase_id) {
      const { data: p } = await ctx.supabase
        .from("as_purchases")
        .select("id,total_kobo,amount_paid_kobo")
        .eq("id", debt.purchase_id)
        .single();
      if (p) {
        const total = Number(p.total_kobo);
        const newPaid = Number(p.amount_paid_kobo) + amountKobo;
        linkedPurchaseStatus = paymentStatusFor(total, newPaid);
        await ctx.supabase
          .from("as_purchases")
          .update({ amount_paid_kobo: newPaid, status: linkedPurchaseStatus })
          .eq("id", debt.purchase_id);
      }
    }

    await writeAuditLog(ctx.supabase, {
      businessId,
      actorId: ctx.userId,
      action: newStatus === "settled" ? "debt_settled" : "debt_payment",
      entityType: "debt",
      entityId: debt.id,
      details: {
        amount_kobo: amountKobo,
        new_balance_kobo: newBalance,
        direction,
        method,
        sale_id: debt.sale_id,
        purchase_id: debt.purchase_id,
      },
    });

    return NextResponse.json({
      debtId: debt.id,
      newBalanceKobo: newBalance,
      status: newStatus,
      linkedSaleStatus,
      linkedPurchaseStatus,
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}
