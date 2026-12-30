import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { writeAudit } from "@/lib/admin-audit";

/** PATCH /api/admin/products/:id { is_active } — activate/deactivate a listing. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
    const body = await req.json();
    if (typeof body.is_active !== "boolean") {
      throw new Error("is_active must be true or false");
    }

    const service = createServiceClient();
    const { data: product, error: findErr } = await service
      .from("as_products")
      .select("id, title, is_active")
      .eq("id", params.id)
      .single();
    if (findErr || !product) throw new Error("Product not found");

    const { error } = await service
      .from("as_products")
      .update({ is_active: body.is_active })
      .eq("id", params.id);
    if (error) throw error;

    await writeAudit(ctx.supabase, {
      actorId: ctx.userId,
      action: body.is_active ? "product.activated" : "product.deactivated",
      entityType: "product",
      entityId: params.id,
      details: { title: product.title, is_active: body.is_active },
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/** DELETE /api/admin/products/:id — permanently remove a listing. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);

    const service = createServiceClient();
    const { data: product, error: findErr } = await service
      .from("as_products")
      .select("id, title")
      .eq("id", params.id)
      .single();
    if (findErr || !product) throw new Error("Product not found");

    const { error } = await service.from("as_products").delete().eq("id", params.id);
    if (error) throw error;

    await writeAudit(ctx.supabase, {
      actorId: ctx.userId,
      action: "product.deleted",
      entityType: "product",
      entityId: params.id,
      details: { title: product.title },
    });

    return NextResponse.json({ deleted: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
