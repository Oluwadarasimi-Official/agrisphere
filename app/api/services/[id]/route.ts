import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { nairaToKobo } from "@/lib/money";
import { SERVICE_CATEGORIES } from "@/lib/services-logistics";

/** Load a service and check ownership / admin rights. */
async function loadOwned(
  ctx: Awaited<ReturnType<typeof requireApiUser>>,
  id: string
) {
  // Regular client respects RLS (owner sees inactive rows; admin via policy).
  const { data, error } = await ctx.supabase
    .from("as_services")
    .select("*")
    .eq("id", id)
    .single();
  if (error || !data) throw new Error("Service not found");
  const isAdmin = ctx.profile.role === "admin";
  if (data.provider_id !== ctx.userId && !isAdmin) {
    throw new Error("You can only manage your own services");
  }
  return { service: data, isAdmin };
}

/** GET /api/services/:id — public detail (inactive only visible to owner/admin). */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("as_services")
      .select(
        "id, title, category, description, price_kobo, price_unit, location, is_active, provider_id, created_at, provider:as_profiles!as_services_provider_id_fkey(full_name)"
      )
      .eq("id", params.id)
      .single();
    if (error || !data) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }
    return NextResponse.json({ service: data });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/** PATCH /api/services/:id — provider-owner or admin. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const { service, isAdmin } = await loadOwned(ctx, params.id);
    const body = await req.json();

    // Admin edits go through the service client because the RLS WITH CHECK
    // on as_services only allows the provider themselves to write.
    const db = isAdmin && service.provider_id !== ctx.userId
      ? createServiceClient()
      : ctx.supabase;

    const updates: Record<string, unknown> = {};
    if (body.title != null) {
      const title = String(body.title).trim();
      if (!title) throw new Error("Title cannot be empty");
      updates.title = title;
    }
    if (body.category != null) {
      const category = String(body.category).trim();
      if (!(SERVICE_CATEGORIES as readonly string[]).includes(category)) {
        throw new Error("Please choose a valid category");
      }
      updates.category = category;
    }
    if (body.description !== undefined) {
      updates.description = String(body.description).trim() || null;
    }
    if (body.price_naira !== undefined) {
      updates.price_kobo = nairaToKobo(body.price_naira);
    }
    if (body.price_unit != null) {
      updates.price_unit = String(body.price_unit).trim() || "per job";
    }
    if (body.location !== undefined) {
      updates.location = String(body.location).trim() || null;
    }
    if (body.is_active !== undefined) {
      updates.is_active = Boolean(body.is_active);
    }
    if (Object.keys(updates).length === 0) {
      throw new Error("Nothing to update");
    }

    const { data, error } = await db
      .from("as_services")
      .update(updates)
      .eq("id", params.id)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ service: data });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/** DELETE /api/services/:id — provider-owner or admin. */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const { service, isAdmin } = await loadOwned(ctx, params.id);
    const db =
      isAdmin && service.provider_id !== ctx.userId
        ? createServiceClient()
        : ctx.supabase;
    const { error } = await db.from("as_services").delete().eq("id", params.id);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (e) {
    return toErrorResponse(e);
  }
}
