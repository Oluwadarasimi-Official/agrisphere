import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { nairaToKobo } from "@/lib/money";
import {
  calcSaleTotals,
  paymentStatusFor,
  balanceOwedKobo,
  saleIdempotencyKey,
} from "@/lib/finance";
import { computeSaleAllocations, getBatchSnapshot } from "@/lib/trader";

const SALES_ROLES = ["owner", "manager", "cashier"];
const PAYMENT_METHODS = ["cash", "bank_transfer", "card", "mobile_money", "credit"] as const;

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

/**
 * POST /api/trader/sales?biz=
 * Body: {
 *   items: [{ item_id, qty, unit_price (naira) }],
 *   discount (naira), customer_id?, customer_name?, customer_phone?,
 *   payment_method: cash|bank_transfer|card|mobile_money|credit,
 *   amount_paid (naira), notes?, idempotency_token
 * }
 * Credit sales → payment_status 'credit', amount_paid 0 (debt rows are handled
 * by the finance module).
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, SALES_ROLES);

    const body = await req.json();
    const rawItems = body.items as
      | { item_id?: string; qty?: number | string; unit_price?: number | string }[]
      | undefined;
    if (!Array.isArray(rawItems) || !rawItems.length) {
      throw new Error("At least one sale line is required");
    }

    const lines = rawItems.map((l) => {
      const itemId = String(l.item_id ?? "");
      const qty = Number(l.qty);
      if (!itemId) throw new Error("Sale line is missing an item");
      if (!Number.isFinite(qty) || qty <= 0) throw new Error("Line quantity must be positive");
      const unitPriceKobo = nairaToKobo(l.unit_price ?? 0);
      return { itemId, qty, unitPriceKobo };
    });

    const paymentMethod = String(body.payment_method ?? "cash");
    if (!PAYMENT_METHODS.includes(paymentMethod as (typeof PAYMENT_METHODS)[number])) {
      throw new Error("Invalid payment method");
    }
    const isCredit = paymentMethod === "credit";

    const discountKobo = nairaToKobo(body.discount ?? 0);
    const amountPaidKobo = isCredit ? 0 : nairaToKobo(body.amount_paid ?? 0);

    const idempotencyToken = String(body.idempotency_token ?? "").trim();
    if (!idempotencyToken) throw new Error("idempotency_token is required");

    // Customer: use existing or create on the fly.
    let customerId: string | null = body.customer_id ? String(body.customer_id) : null;
    const customerName = String(body.customer_name ?? "").trim() || null;
    if (customerId) {
      const { data: c } = await ctx.supabase
        .from("as_customers")
        .select("id")
        .eq("id", customerId)
        .eq("business_id", businessId)
        .single();
      if (!c) throw new Error("Customer not found in this business");
    } else if (customerName) {
      const { data: created, error: cErr } = await ctx.supabase
        .from("as_customers")
        .insert({
          business_id: businessId,
          name: customerName,
          phone: body.customer_phone ? String(body.customer_phone).trim() : null,
        })
        .select("id")
        .single();
      if (cErr || !created) throw new Error(cErr?.message ?? "Could not create customer");
      customerId = created.id as string;
    }

    // FIFO allocation (throws on insufficient stock → no oversell).
    const allocs = await computeSaleAllocations(
      ctx.supabase,
      businessId,
      lines.map((l) => ({ itemId: l.itemId, qty: l.qty }))
    );

    // Money math, all server-side, integer kobo.
    const grossKobo = lines.reduce(
      (s, l) => s + Math.round(l.qty * l.unitPriceKobo),
      0
    );
    const { netKobo } = calcSaleTotals(grossKobo, discountKobo);
    balanceOwedKobo(netKobo, amountPaidKobo); // throws if paid > net
    const paymentStatus = isCredit
      ? "credit"
      : paymentStatusFor(netKobo, amountPaidKobo);

    const saleNumber = (await ctx.supabase.rpc("as_next_doc_number", {
      p_business_id: businessId,
      p_prefix: "SALE",
    })) as { data: string | null; error: unknown };
    if (saleNumber.error || !saleNumber.data) {
      throw new Error("Could not generate a sale number");
    }

    // Build RPC payloads.
    const batchIds = allocs.flatMap((a) => a.allocations.map((x) => x.batchId));
    const snap = await getBatchSnapshot(ctx.supabase, businessId, batchIds);

    const pItems = allocs.map((a, i) => {
      const line = lines[i];
      return {
        item_id: a.itemId,
        qty: a.qty,
        unit_price_kobo: line.unitPriceKobo,
        unit_cost_kobo: a.unitCostKobo,
        line_total_kobo: Math.round(line.qty * line.unitPriceKobo),
        line_cost_kobo: a.lineCostKobo,
        fifo_allocations: a.allocations.map((x) => ({
          batch_id: x.batchId,
          qty: x.qty,
          cost_kobo: x.costKobo,
        })),
      };
    });

    const pBatchUpdates = allocs.flatMap((a) =>
      a.allocations.map((x) => {
        const s = snap.get(x.batchId);
        if (!s) throw new Error("Batch disappeared during sale");
        return {
          batch_id: x.batchId,
          new_remaining_qty: Math.max(0, s.remainingQty - x.qty),
          new_remaining_cost_kobo: Math.max(0, s.remainingCostKobo - x.costKobo),
        };
      })
    );

    const pMovements = allocs.flatMap((a) =>
      a.allocations.map((x) => ({
        item_id: a.itemId,
        batch_id: x.batchId,
        qty: -x.qty,
        note: `Sale ${saleNumber.data}`,
      }))
    );

    const { data: saleId, error: rpcErr } = await ctx.supabase.rpc(
      "as_apply_sale",
      {
        p_business_id: businessId,
        p_idempotency_key: saleIdempotencyKey(businessId, idempotencyToken),
        p_sale_number: saleNumber.data,
        p_customer_id: customerId,
        p_customer_name: customerName,
        p_gross_kobo: grossKobo,
        p_discount_kobo: discountKobo,
        p_net_kobo: netKobo,
        p_amount_paid_kobo: amountPaidKobo,
        p_payment_status: paymentStatus,
        p_payment_method: paymentMethod,
        p_notes: body.notes ? String(body.notes).slice(0, 1000) : null,
        p_created_by: ctx.userId,
        p_items: pItems,
        p_batch_updates: pBatchUpdates,
        p_movements: pMovements,
      }
    );
    if (rpcErr) throw new Error((rpcErr as { message?: string }).message ?? "Sale failed");

    return NextResponse.json(
      { id: saleId as string, sale_number: saleNumber.data, payment_status: paymentStatus },
      { status: 201 }
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * GET /api/trader/sales?biz=&from=&to=&q=
 * List sales (date range + search by sale number / customer).
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);

    const sp = req.nextUrl.searchParams;
    const from = sp.get("from");
    const to = sp.get("to");
    const q = sp.get("q")?.trim() ?? "";
    const limit = Math.min(Number(sp.get("limit") ?? 50), 200);

    let query = ctx.supabase
      .from("as_sales")
      .select(
        "id, sale_number, customer_id, customer_name, gross_kobo, discount_kobo, net_kobo, amount_paid_kobo, payment_status, payment_method, notes, created_by, created_at"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (from) query = query.gte("created_at", `${from}T00:00:00`);
    if (to) query = query.lte("created_at", `${to}T23:59:59`);
    if (q) query = query.or(`sale_number.ilike.%${q}%,customer_name.ilike.%${q}%`);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ sales: data ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}
