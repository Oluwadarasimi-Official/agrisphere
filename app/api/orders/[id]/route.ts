import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import type { OrderStatus } from "@/lib/types";

type Params = { params: { id: string } };

const ORDER_SELECT = [
  "id",
  "order_number",
  "buyer_id",
  "seller_id",
  "subtotal_kobo",
  "status",
  "payment_method",
  "payment_status",
  "shipping_address",
  "created_at",
  "buyer:as_profiles!as_orders_buyer_id_fkey(full_name, location)",
  "seller:as_profiles!as_orders_seller_id_fkey(full_name, location, business_name)",
].join(",");

const ITEM_SELECT = "id, product_id, title, qty, unit_price_kobo, line_total_kobo";

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** GET /api/orders/:id — visible to buyer, seller, or admin (RLS enforces). */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireApiUser();
    const { data: order, error } = await ctx.supabase
      .from("as_orders")
      .select(ORDER_SELECT)
      .eq("id", params.id)
      .maybeSingle();
    if (error) throw error;
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const { data: items, error: itemsErr } = await ctx.supabase
      .from("as_order_items")
      .select(ITEM_SELECT)
      .eq("order_id", params.id);
    if (itemsErr) throw itemsErr;

    return NextResponse.json({ order, items: items ?? [] });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * PATCH /api/orders/:id — seller of the order (or admin) advances status:
 * pending → confirmed → shipped → delivered, or → cancelled from pending/confirmed.
 * Cancelling restores the reserved stock. Notifies the buyer on every change.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireApiUser();
    const body = (await req.json()) as { status?: string };
    const next = String(body.status ?? "") as OrderStatus;
    const valid: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
    if (!valid.includes(next)) throw new Error("Invalid status");

    const { data: order, error } = await ctx.supabase
      .from("as_orders")
      .select("id, order_number, buyer_id, seller_id, status")
      .eq("id", params.id)
      .maybeSingle();
    if (error) throw error;
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const isSeller = order.seller_id === ctx.userId;
    const isAdmin = ctx.profile.role === "admin";
    if (!isSeller && !isAdmin) {
      return NextResponse.json(
        { error: "Only the seller can update this order's status" },
        { status: 403 }
      );
    }

    const current = order.status as OrderStatus;
    if (!TRANSITIONS[current].includes(next)) {
      return NextResponse.json(
        { error: `Cannot change order from ${STATUS_LABELS[current]} to ${STATUS_LABELS[next]}` },
        { status: 400 }
      );
    }

    const { data: updated, error: updErr } = await ctx.supabase
      .from("as_orders")
      .update({ status: next })
      .eq("id", params.id)
      .select("id, order_number, status")
      .single();
    if (updErr) throw updErr;

    // Cancelling releases the reserved stock back to the listings.
    if (next === "cancelled" && (current === "pending" || current === "confirmed")) {
      const { data: items } = await ctx.supabase
        .from("as_order_items")
        .select("product_id, qty")
        .eq("order_id", params.id);
      for (const item of items ?? []) {
        if (!item.product_id) continue;
        const { data: prod } = await ctx.supabase
          .from("as_products")
          .select("stock")
          .eq("id", item.product_id)
          .maybeSingle();
        if (prod) {
          await ctx.supabase
            .from("as_products")
            .update({ stock: (prod.stock as number) + (item.qty as number) })
            .eq("id", item.product_id);
        }
      }
    }

    // Notify the buyer.
    await ctx.supabase.rpc("as_notify_user", {
      p_user_id: order.buyer_id,
      p_type: "order_update",
      p_title: `Order ${order.order_number}: ${STATUS_LABELS[next]}`,
      p_body:
        next === "cancelled"
          ? "Your order was cancelled. The items are back in stock."
          : `Your order is now ${STATUS_LABELS[next].toLowerCase()}.`,
      p_link: `/orders/${params.id}`,
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    return toErrorResponse(err);
  }
}
