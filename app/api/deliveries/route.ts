import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

const DETAIL_SELECT =
  "id, requester_id, transporter_id, pickup, destination, produce, quantity, unit, delivery_date, status, created_at, requester:as_profiles!as_deliveries_requester_id_fkey(full_name), transporter:as_profiles!as_deliveries_transporter_id_fkey(full_name)";

/**
 * GET /api/deliveries
 * - myDeliveries: I requested them
 * - myJobs: I am the transporter
 * - available: pending, unassigned — any signed-in user may claim
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();

    const [{ data: myDeliveries, error: e1 }, { data: myJobs, error: e2 }] =
      await Promise.all([
        ctx.supabase
          .from("as_deliveries")
          .select(DETAIL_SELECT)
          .eq("requester_id", ctx.userId)
          .order("created_at", { ascending: false }),
        ctx.supabase
          .from("as_deliveries")
          .select(DETAIL_SELECT)
          .eq("transporter_id", ctx.userId)
          .order("created_at", { ascending: false }),
      ]);
    if (e1) throw e1;
    if (e2) throw e2;

    // Available jobs are not visible under RLS to bystanders, so use the
    // service client — manually scoped to pending + unassigned only.
    const service = createServiceClient();
    const { data: available, error: e3 } = await service
      .from("as_deliveries")
      .select(DETAIL_SELECT)
      .is("transporter_id", null)
      .eq("status", "pending")
      .neq("requester_id", ctx.userId)
      .order("created_at", { ascending: false });
    if (e3) throw e3;

    return NextResponse.json({
      myDeliveries: myDeliveries ?? [],
      myJobs: myJobs ?? [],
      available: available ?? [],
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * POST /api/deliveries { pickup, destination, produce, quantity, unit, delivery_date }
 * requester = current user.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json();

    const pickup = String(body.pickup ?? "").trim();
    const destination = String(body.destination ?? "").trim();
    const produce = String(body.produce ?? "").trim();
    if (!pickup) throw new Error("Pickup location is required");
    if (!destination) throw new Error("Destination is required");
    if (!produce) throw new Error("Produce/item is required");

    const quantity = Number(body.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("Quantity must be a positive number");
    }
    const unit = String(body.unit ?? "kg").trim() || "kg";
    const deliveryDate =
      body.delivery_date != null && String(body.delivery_date).trim()
        ? String(body.delivery_date).trim()
        : null;

    const { data, error } = await ctx.supabase
      .from("as_deliveries")
      .insert({
        requester_id: ctx.userId,
        pickup,
        destination,
        produce,
        quantity,
        unit,
        delivery_date: deliveryDate,
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ delivery: data }, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}
