import { NextRequest, NextResponse } from "next/server";
import {
  requireApiUser,
  requireBusinessMember,
  toErrorResponse,
} from "@/lib/auth";
import { receiveStock, recordReturnOutMovement, writeAuditLog } from "@/lib/traderFinance";

function bizOf(req: NextRequest): string {
  const biz = req.nextUrl.searchParams.get("biz");
  if (!biz) throw new Error("Missing ?biz= business id");
  return biz;
}

const PAYMENT_METHODS = ["cash", "bank_transfer", "card", "mobile_money"];

/**
 * GET /api/trader/returns?biz=
 *   default → returns list
 *   ?mode=sales → recent sales (for the "new return" sale picker)
 *   ?mode=saleDetail&saleId= → one sale with items + already-returned qtys
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId);
    const mode = req.nextUrl.searchParams.get("mode");

    if (mode === "sales") {
      const { data, error } = await ctx.supabase
        .from("as_sales")
        .select("id,sale_number,customer_name,net_kobo,created_at")
        .eq("business_id", businessId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return NextResponse.json({ sales: data ?? [] });
    }

    if (mode === "saleDetail") {
      const saleId = req.nextUrl.searchParams.get("saleId");
      if (!saleId) throw new Error("Missing saleId");
      const { data: sale, error: saleErr } = await ctx.supabase
        .from("as_sales")
        .select("id,sale_number,customer_name,net_kobo,created_at")
        .eq("id", saleId)
        .eq("business_id", businessId)
        .single();
      if (saleErr || !sale) throw new Error("Sale not found");

      const { data: saleItemsRaw, error: itemsErr } = await ctx.supabase
        .from("as_sale_items")
        .select("id,item_id,qty,unit_price_kobo,unit_cost_kobo,line_total_kobo,as_inventory_items(name,unit)")
        .eq("sale_id", saleId);
      if (itemsErr) throw itemsErr;
      const saleItems = (saleItemsRaw ?? []) as unknown as {
        id: string;
        item_id: string;
        qty: string;
        unit_price_kobo: number;
        unit_cost_kobo: number;
        line_total_kobo: number;
        as_inventory_items:
          | { name: string; unit: string }
          | { name: string; unit: string }[]
          | null;
      }[];

      // Already-returned qty per sale item (only count returns for this business).
      const itemIds = saleItems.map((i) => i.id);
      let returnedByItem: Record<string, number> = {};
      if (itemIds.length > 0) {
        const { data: retItems, error: retErr } = await ctx.supabase
          .from("as_return_items")
          .select("sale_item_id,qty,as_returns!inner(business_id)")
          .in("sale_item_id", itemIds)
          .eq("as_returns.business_id", businessId);
        if (retErr) throw retErr;
        returnedByItem = (retItems ?? []).reduce(
          (acc: Record<string, number>, r: { sale_item_id: string; qty: string }) => {
            acc[r.sale_item_id] = (acc[r.sale_item_id] ?? 0) + Number(r.qty);
            return acc;
          },
          {}
        );
      }

      return NextResponse.json({
        sale,
        items: saleItems.map((i) => {
          const nested = i.as_inventory_items;
          const info = Array.isArray(nested) ? nested[0] : nested;
          return {
            id: i.id,
            itemId: i.item_id,
            name: info?.name ?? "Item",
            unit: info?.unit ?? "item",
            qty: Number(i.qty),
            unitPriceKobo: Number(i.unit_price_kobo),
            unitCostKobo: Number(i.unit_cost_kobo),
            lineTotalKobo: Number(i.line_total_kobo),
            alreadyReturned: returnedByItem[i.id] ?? 0,
          };
        }),
      });
    }

    const { data: returnsRaw, error } = await ctx.supabase
      .from("as_returns")
      .select(
        "id,reason,total_refund_kobo,created_at,sale_id,as_sales(sale_number,customer_name)"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;
    const returnRows = (returnsRaw ?? []) as unknown as {
      id: string;
      reason: string | null;
      total_refund_kobo: number;
      created_at: string;
      sale_id: string;
      as_sales:
        | { sale_number: string; customer_name: string | null }
        | { sale_number: string; customer_name: string | null }[]
        | null;
    }[];

    const returnIds = returnRows.map((r) => r.id);
    let itemCounts: Record<string, number> = {};
    if (returnIds.length > 0) {
      const { data: ri } = await ctx.supabase
        .from("as_return_items")
        .select("return_id")
        .in("return_id", returnIds);
      itemCounts = (ri ?? []).reduce(
        (acc: Record<string, number>, r: { return_id: string }) => {
          acc[r.return_id] = (acc[r.return_id] ?? 0) + 1;
          return acc;
        },
        {}
      );
    }

    return NextResponse.json({
      returns: returnRows.map((r) => {
        const nested = r.as_sales;
        const info = Array.isArray(nested) ? nested[0] : nested;
        return {
          id: r.id,
          reason: r.reason,
          totalRefundKobo: Number(r.total_refund_kobo),
          createdAt: r.created_at,
          saleId: r.sale_id,
          saleNumber: info?.sale_number ?? "—",
          customerName: info?.customer_name ?? null,
          itemCount: itemCounts[r.id] ?? 0,
        };
      }),
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * POST /api/trader/returns?biz=
 * Body: {
 *   saleId, reason?, restockDefault?: boolean, refundPaidOut?: boolean,
 *   method?: string,
 *   items: [{ saleItemId, qty, restock? }]
 * }
 * Refund per item is recomputed server-side as qty × sale unit price.
 * Restocked items create a NEW batch at the original unit cost (FIFO stays
 * sane) + a 'return_in' movement; non-restocked items get a 'return_out'
 * movement with no stock change. A paid-out refund is recorded as an 'out'
 * payment. Writes an audit row. Roles: owner, manager.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const businessId = bizOf(req);
    await requireBusinessMember(ctx, businessId, ["owner", "manager"]);

    const body = await req.json();
    const saleId = body.saleId;
    if (!saleId) throw new Error("Select a sale");

    const rawItems = body.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      throw new Error("Select at least one item to return");
    }
    if (rawItems.length > 50) throw new Error("Too many line items");

    const restockDefault = body.restockDefault !== false;
    const refundPaidOut = body.refundPaidOut === true;
    const method = body.method ?? "cash";
    if (refundPaidOut && !PAYMENT_METHODS.includes(method)) {
      throw new Error("Invalid payment method");
    }

    // --- sale belongs to this business ---
    const { data: sale, error: saleErr } = await ctx.supabase
      .from("as_sales")
      .select("id,customer_id,customer_name")
      .eq("id", saleId)
      .eq("business_id", businessId)
      .single();
    if (saleErr || !sale) throw new Error("Sale not found");

    // --- sale items + already-returned qtys ---
    const { data: saleItems, error: itemsErr } = await ctx.supabase
      .from("as_sale_items")
      .select("id,item_id,qty,unit_price_kobo,unit_cost_kobo")
      .eq("sale_id", saleId);
    if (itemsErr) throw itemsErr;
    const itemById = new Map(
      (saleItems ?? []).map((i: { id: string }) => [i.id, i])
    );

    const saleItemIds = Array.from(itemById.keys());
    const returnedByItem: Record<string, number> = {};
    if (saleItemIds.length > 0) {
      const { data: retItems } = await ctx.supabase
        .from("as_return_items")
        .select("sale_item_id,qty,as_returns!inner(business_id)")
        .in("sale_item_id", saleItemIds)
        .eq("as_returns.business_id", businessId);
      for (const r of (retItems ?? []) as { sale_item_id: string; qty: string }[]) {
        returnedByItem[r.sale_item_id] =
          (returnedByItem[r.sale_item_id] ?? 0) + Number(r.qty);
      }
    }

    // --- validate + recompute each return line ---
    const lines = rawItems.map(
      (
        it: { saleItemId: string; qty: unknown; restock?: boolean },
        idx: number
      ) => {
        const si = itemById.get(it.saleItemId) as
          | {
              id: string;
              item_id: string;
              qty: string;
              unit_price_kobo: number;
              unit_cost_kobo: number;
            }
          | undefined;
        if (!si) throw new Error(`Sale item on line ${idx + 1} not found`);
        const qty = Number(it.qty);
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error(`Invalid quantity on line ${idx + 1}`);
        }
        const maxReturnable = Number(si.qty) - (returnedByItem[si.id] ?? 0);
        if (qty - maxReturnable > 1e-9) {
          throw new Error(
            `Line ${idx + 1}: only ${maxReturnable} can still be returned`
          );
        }
        const restock = it.restock ?? restockDefault;
        const refundKobo = Math.round(qty * Number(si.unit_price_kobo));
        const costKobo = Math.round(qty * Number(si.unit_cost_kobo));
        return {
          saleItemId: si.id,
          itemId: si.item_id,
          qty,
          restock,
          refundKobo,
          costKobo,
        };
      }
    );
    const totalRefundKobo = lines.reduce((s, l) => s + l.refundKobo, 0);

    // --- insert return + items ---
    const { data: ret, error: retErr } = await ctx.supabase
      .from("as_returns")
      .insert({
        business_id: businessId,
        sale_id: saleId,
        reason: body.reason?.trim() || null,
        total_refund_kobo: totalRefundKobo,
        created_by: ctx.userId,
      })
      .select("id")
      .single();
    if (retErr || !ret) throw new Error(retErr?.message ?? "Could not save return");
    const returnId = ret.id as string;

    const { error: riErr } = await ctx.supabase.from("as_return_items").insert(
      lines.map((l) => ({
        return_id: returnId,
        sale_item_id: l.saleItemId,
        qty: l.qty,
        refund_kobo: l.refundKobo,
        restock: l.restock,
      }))
    );
    if (riErr) throw riErr;

    // --- stock handling per line ---
    for (const l of lines) {
      if (l.restock) {
        // New batch at the item's ORIGINAL unit cost — keeps FIFO sane.
        await receiveStock({
          supabase: ctx.supabase,
          businessId,
          itemId: l.itemId,
          qty: l.qty,
          totalCostKobo: l.costKobo,
          kind: "return",
          referenceId: returnId,
          createdBy: ctx.userId,
        });
      } else {
        await recordReturnOutMovement({
          supabase: ctx.supabase,
          businessId,
          itemId: l.itemId,
          qty: l.qty,
          returnId,
          createdBy: ctx.userId,
        });
      }
    }

    // --- refund payout recorded as an 'out' payment ---
    if (refundPaidOut && totalRefundKobo > 0) {
      const { error: payErr } = await ctx.supabase.from("as_payments").insert({
        business_id: businessId,
        direction: "out",
        amount_kobo: totalRefundKobo,
        method,
        sale_id: saleId,
        customer_id: sale.customer_id,
        reference: "refund",
        created_by: ctx.userId,
      });
      if (payErr) throw payErr;
    }

    await writeAuditLog(ctx.supabase, {
      businessId,
      actorId: ctx.userId,
      action: "return_created",
      entityType: "return",
      entityId: returnId,
      details: {
        sale_id: saleId,
        total_refund_kobo: totalRefundKobo,
        refund_paid_out: refundPaidOut,
        lines: lines.length,
      },
    });

    return NextResponse.json({ returnId, totalRefundKobo });
  } catch (e) {
    return toErrorResponse(e);
  }
}
