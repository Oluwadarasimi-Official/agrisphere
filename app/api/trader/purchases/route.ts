import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { assertKobo } from "@/lib/money";
import { paymentStatusFor } from "@/lib/finance";
import { receiveStock } from "@/lib/trader";
import { writeAuditLog } from "@/lib/traderFinance";

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

const PAYMENT_METHODS = ["cash", "bank_transfer", "card", "mobile_money"];

/**
 * GET /api/trader/purchases?biz=
 *   default → purchase list (supplier name, totals, status)
 *   ?mode=suppliers → supplier list for the form
 *   ?mode=items → active inventory items for the form
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);
    const mode = req.nextUrl.searchParams.get("mode");

    if (mode === "suppliers") {
      const { data, error } = await ctx.supabase
        .from("as_suppliers")
        .select("id,name,phone,location")
        .eq("business_id", businessId)
        .order("name");
      if (error) throw error;
      return NextResponse.json({ suppliers: data ?? [] });
    }

    if (mode === "items") {
      const { data, error } = await ctx.supabase
        .from("as_inventory_items")
        .select("id,name,sku,unit,selling_price_kobo")
        .eq("business_id", businessId)
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return NextResponse.json({ items: data ?? [] });
    }

    const { data, error } = await ctx.supabase
      .from("as_purchases")
      .select(
        "id,total_kobo,amount_paid_kobo,status,notes,created_at,supplier_id,as_suppliers(name)"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    return NextResponse.json({ purchases: data ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * POST /api/trader/purchases?biz=
 * Body: {
 *   supplierId?: string, newSupplier?: {name, phone?, location?},
 *   notes?: string, amountPaidKobo?: number, paymentMethod?: string,
 *   items: [{ itemId, qty, unitCostKobo }]
 * }
 * Creates as_purchases + as_purchase_items, receives stock per line
 * (batch + movement via receiveStock), records an 'out' payment for the
 * amount paid, and creates/updates a supplier debt for the remainder.
 * Roles: owner, manager.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, ["owner", "manager"]);

    const body = await req.json();
    const rawItems = body.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new Error("Add at least one item");
    }
    if (rawItems.length > 100) throw new Error("Too many line items");

    // --- supplier: existing or create-on-the-fly ---
    let supplierId: string | null = body.supplierId ?? null;
    if (!supplierId && body.newSupplier?.name?.trim()) {
      const { data, error } = await ctx.supabase
        .from("as_suppliers")
        .insert({
          business_id: businessId,
          name: body.newSupplier.name.trim(),
          phone: body.newSupplier.phone?.trim() || null,
          location: body.newSupplier.location?.trim() || null,
        })
        .select("id")
        .single();
      if (error || !data) throw new Error(error?.message ?? "Could not create supplier");
      supplierId = data.id as string;
    } else if (supplierId) {
      const { data } = await ctx.supabase
        .from("as_suppliers")
        .select("id")
        .eq("id", supplierId)
        .eq("business_id", businessId)
        .single();
      if (!data) throw new Error("Supplier not found");
    }

    // --- validate items belong to this business; recompute money server-side ---
    const itemIds = Array.from(
      new Set(rawItems.map((i: { itemId: string }) => i.itemId))
    );
    const { data: invItems, error: invErr } = await ctx.supabase
      .from("as_inventory_items")
      .select("id")
      .eq("business_id", businessId)
      .in("id", itemIds);
    if (invErr) throw invErr;
    const validIds = new Set((invItems ?? []).map((r: { id: string }) => r.id));

    const lines = rawItems.map(
      (it: { itemId: string; qty: unknown; unitCostKobo: unknown }, idx: number) => {
        if (!it.itemId || !validIds.has(it.itemId)) {
          throw new Error(`Item on line ${idx + 1} not found`);
        }
        const qty = Number(it.qty);
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error(`Invalid quantity on line ${idx + 1}`);
        }
        const unitCostKobo = Number(it.unitCostKobo);
        assertKobo(unitCostKobo);
        const lineTotalKobo = Math.round(qty * unitCostKobo);
        return { itemId: it.itemId, qty, unitCostKobo, lineTotalKobo };
      }
    );
    const totalKobo = lines.reduce(
      (s: number, l: { lineTotalKobo: number }) => s + l.lineTotalKobo,
      0
    );

    let paidKobo = Number(body.amountPaidKobo ?? 0);
    if (!Number.isFinite(paidKobo) || paidKobo < 0) {
      throw new Error("Invalid amount paid");
    }
    paidKobo = Math.min(Math.round(paidKobo), totalKobo);

    const method = body.paymentMethod ?? "cash";
    if (!PAYMENT_METHODS.includes(method)) throw new Error("Invalid payment method");

    // --- insert purchase + items ---
    const { data: pur, error: purErr } = await ctx.supabase
      .from("as_purchases")
      .insert({
        business_id: businessId,
        supplier_id: supplierId,
        total_kobo: totalKobo,
        amount_paid_kobo: paidKobo,
        status: paymentStatusFor(totalKobo, paidKobo),
        notes: body.notes?.trim() || null,
        created_by: ctx.userId,
      })
      .select("id")
      .single();
    if (purErr || !pur) throw new Error(purErr?.message ?? "Could not save purchase");
    const purchaseId = pur.id as string;

    const { error: itemsErr } = await ctx.supabase.from("as_purchase_items").insert(
      lines.map((l: { itemId: string; qty: number; unitCostKobo: number; lineTotalKobo: number }) => ({
        purchase_id: purchaseId,
        item_id: l.itemId,
        qty: l.qty,
        unit_cost_kobo: l.unitCostKobo,
        line_total_kobo: l.lineTotalKobo,
      }))
    );
    if (itemsErr) throw itemsErr;

    // --- receive stock per line (batch + movement) ---
    for (const l of lines) {
      await receiveStock(ctx.supabase, {
        businessId,
        itemId: l.itemId,
        qty: l.qty,
        unitCostKobo: l.unitCostKobo,
        createdBy: ctx.userId,
        note: `Purchase ${purchaseId}`,
      });
    }

    // --- record the initial cash-out payment ---
    if (paidKobo > 0) {
      const { error: payErr } = await ctx.supabase.from("as_payments").insert({
        business_id: businessId,
        direction: "out",
        amount_kobo: paidKobo,
        method,
        purchase_id: purchaseId,
        supplier_id: supplierId,
        reference: "purchase",
        created_by: ctx.userId,
      });
      if (payErr) throw payErr;
    }

    // --- debt for the unpaid remainder ---
    let debtId: string | null = null;
    if (paidKobo < totalKobo) {
      const balance = totalKobo - paidKobo;
      const { data: debt, error: debtErr } = await ctx.supabase
        .from("as_debts")
        .insert({
          business_id: businessId,
          party_type: "supplier",
          supplier_id: supplierId,
          purchase_id: purchaseId,
          amount_kobo: totalKobo,
          balance_kobo: balance,
          status: paidKobo > 0 ? "partial" : "open",
        })
        .select("id")
        .single();
      if (debtErr || !debt) throw new Error(debtErr?.message ?? "Could not record debt");
      debtId = debt.id as string;
    }

    await writeAuditLog(ctx.supabase, {
      businessId,
      actorId: ctx.userId,
      action: "purchase_created",
      entityType: "purchase",
      entityId: purchaseId,
      details: { total_kobo: totalKobo, paid_kobo: paidKobo, lines: lines.length },
    });

    return NextResponse.json({
      purchaseId,
      totalKobo,
      paidKobo,
      debtId,
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}
