import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { validateProductInput } from "../validation";
import { PRODUCT_SELECT } from "../validation";

type Params = { params: { id: string } };

async function getOwnedProduct(ctx: Awaited<ReturnType<typeof requireApiUser>>, id: string) {
  const { data: product, error } = await ctx.supabase
    .from("as_products")
    .select("id, seller_id")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!product) return null;
  if (product.seller_id !== ctx.userId && ctx.profile.role !== "admin") {
    throw Object.assign(new Error("You can only manage your own listings"), { status: 403 });
  }
  return product;
}

/** GET /api/products/:id — public product detail. */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("as_products")
      .select(PRODUCT_SELECT)
      .eq("id", params.id)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json({ product: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/** PATCH /api/products/:id — seller (owner) or admin updates the listing. */
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireApiUser();
    const product = await getOwnedProduct(ctx, params.id);
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const body = (await req.json()) as Record<string, unknown>;
    const fields = validateProductInput(body, true);
    if (Object.keys(fields).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    if (fields.category_id) {
      const { data: cat } = await ctx.supabase
        .from("as_categories")
        .select("id")
        .eq("id", fields.category_id as string)
        .maybeSingle();
      if (!cat) throw new Error("Category not found");
    }

    const { data, error } = await ctx.supabase
      .from("as_products")
      .update(fields)
      .eq("id", params.id)
      .select(PRODUCT_SELECT)
      .single();
    if (error) throw error;
    return NextResponse.json({ product: data });
  } catch (err) {
    const anyErr = err as { status?: number };
    if (anyErr.status === 403) {
      return NextResponse.json({ error: (err as Error).message }, { status: 403 });
    }
    return toErrorResponse(err);
  }
}

/** DELETE /api/products/:id — seller (owner) or admin deletes the listing. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const ctx = await requireApiUser();
    const product = await getOwnedProduct(ctx, params.id);
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const { error } = await ctx.supabase.from("as_products").delete().eq("id", params.id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    const anyErr = err as { status?: number };
    if (anyErr.status === 403) {
      return NextResponse.json({ error: (err as Error).message }, { status: 403 });
    }
    return toErrorResponse(err);
  }
}
