import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

const UUID_RE = /^[0-9a-f-]{36}$/i;

/**
 * POST /api/reviews — buyer leaves one review per product (upsert).
 * Body: { productId, rating (1–5), comment? }
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = (await req.json()) as {
      productId?: string;
      rating?: number;
      comment?: string;
    };

    const productId = String(body.productId ?? "").trim();
    if (!UUID_RE.test(productId)) throw new Error("Invalid product");

    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error("Rating must be a whole number from 1 to 5");
    }

    const comment = String(body.comment ?? "").trim().slice(0, 2000);

    const { data: product, error: prodErr } = await ctx.supabase
      .from("as_products")
      .select("id")
      .eq("id", productId)
      .maybeSingle();
    if (prodErr) throw prodErr;
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const { data, error } = await ctx.supabase
      .from("as_product_reviews")
      .upsert(
        {
          product_id: productId,
          buyer_id: ctx.userId,
          rating,
          comment: comment || null,
        },
        { onConflict: "product_id,buyer_id" }
      )
      .select("id, rating, comment, created_at")
      .single();
    if (error) throw error;

    return NextResponse.json({ review: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
