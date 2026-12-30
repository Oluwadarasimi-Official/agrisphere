import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

const PAYMENT_METHODS = ["cash", "bank_transfer", "card", "mobile_money"] as const;
const UUID_RE = /^[0-9a-f-]{36}$/i;

interface OrderLine {
  productId: string;
  qty: number;
}

/**
 * POST /api/orders — place an order from cart lines.
 * Body: { items: [{ productId, qty }], shippingAddress, paymentMethod }
 *
 * Server validates everything: product existence, active status, stock,
 * single-seller grouping, and calls the atomic as_checkout RPC per seller
 * group (row locks prevent oversells). payment_status stays 'pending' —
 * no payment is ever claimed as succeeded here.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = (await req.json()) as {
      items?: OrderLine[];
      shippingAddress?: string;
      paymentMethod?: string;
    };

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) throw new Error("Your cart is empty");
    if (rawItems.length > 50) throw new Error("Too many items in one order");

    const shippingAddress = String(body.shippingAddress ?? "").trim();
    if (shippingAddress.length < 10) throw new Error("Please provide a full shipping address");
    if (shippingAddress.length > 2000) throw new Error("Shipping address is too long");

    const paymentMethod = String(body.paymentMethod ?? "");
    if (!(PAYMENT_METHODS as readonly string[]).includes(paymentMethod)) {
      throw new Error("Invalid payment method");
    }

    // Normalize + dedupe lines.
    const lines = new Map<string, number>();
    for (const it of rawItems) {
      const pid = String(it?.productId ?? "").trim();
      const qty = Number(it?.qty);
      if (!UUID_RE.test(pid)) throw new Error("Invalid product in cart");
      if (!Number.isInteger(qty) || qty < 1 || qty > 999) {
        throw new Error("Invalid quantity in cart");
      }
      lines.set(pid, Math.min(999, (lines.get(pid) ?? 0) + qty));
    }
    const productIds = Array.from(lines.keys());

    // Fetch current server-side product state (price/stock/active/seller).
    const { data: products, error: prodErr } = await ctx.supabase
      .from("as_products")
      .select("id, seller_id, price_kobo, stock, is_active, title")
      .in("id", productIds);
    if (prodErr) throw prodErr;
    const byId = new Map((products ?? []).map((p) => [p.id as string, p]));

    for (const pid of productIds) {
      const p = byId.get(pid);
      if (!p) throw new Error("A product in your cart no longer exists");
      if (!p.is_active) throw new Error(`"${p.title}" is no longer available`);
      if ((p.stock as number) < (lines.get(pid) as number)) {
        throw new Error(`Only ${p.stock} left in stock for "${p.title}"`);
      }
    }

    // Group lines by seller — one atomic order per seller.
    const bySeller = new Map<string, { product_id: string; qty: number }[]>();
    for (const pid of productIds) {
      const p = byId.get(pid)!;
      const group = bySeller.get(p.seller_id as string) ?? [];
      group.push({ product_id: pid, qty: lines.get(pid) as number });
      bySeller.set(p.seller_id as string, group);
    }

    const orders: { id: string; order_number: string }[] = [];
    for (const group of Array.from(bySeller.values())) {
      const { data: orderId, error: rpcErr } = await ctx.supabase.rpc("as_checkout", {
        p_buyer_id: ctx.userId,
        p_items: group,
        p_shipping: shippingAddress,
        p_method: paymentMethod,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      const { data: order, error: ordErr } = await ctx.supabase
        .from("as_orders")
        .select("id, order_number")
        .eq("id", orderId as string)
        .single();
      if (ordErr) throw ordErr;
      orders.push(order);
    }

    return NextResponse.json({ orders }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
