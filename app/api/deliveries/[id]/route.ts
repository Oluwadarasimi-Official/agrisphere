import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import type { DeliveryStatus } from "@/lib/services-logistics";

type Action = "claim" | "start" | "deliver" | "cancel";

const ACTION_FROM: Record<Action, DeliveryStatus> = {
  claim: "pending",
  start: "assigned",
  deliver: "in_transit",
  cancel: "pending",
};
const ACTION_TO: Record<Action, DeliveryStatus> = {
  claim: "assigned",
  start: "in_transit",
  deliver: "delivered",
  cancel: "cancelled",
};

/**
 * PATCH /api/deliveries/:id { action: claim|start|deliver|cancel } or { status }
 * - claim: any signed-in user, delivery must be pending & unassigned
 * - start / deliver: the transporter only (assigned → in_transit → delivered)
 * - cancel: the requester only, while pending or assigned
 * The other party is notified on every status change.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json();
    const rawAction = String(body.action ?? body.status ?? "").trim();

    // Normalize { status } payloads into the matching action.
    let action: Action;
    if (rawAction === "assigned" || rawAction === "claim") action = "claim";
    else if (rawAction === "in_transit" || rawAction === "start") action = "start";
    else if (rawAction === "delivered" || rawAction === "deliver") action = "deliver";
    else if (rawAction === "cancelled" || rawAction === "cancel") action = "cancel";
    else throw new Error("Invalid action");

    const service = createServiceClient();
    const { data: delivery, error } = await service
      .from("as_deliveries")
      .select("id, requester_id, transporter_id, status, pickup, destination, produce")
      .eq("id", params.id)
      .single();
    if (error || !delivery) throw new Error("Delivery not found");

    const isAdmin = ctx.profile.role === "admin";
    const isRequester = delivery.requester_id === ctx.userId;
    const isTransporter =
      delivery.transporter_id === ctx.userId || isAdmin;

    // Validate the transition + the actor.
    switch (action) {
      case "claim":
        if (delivery.status !== "pending" || delivery.transporter_id) {
          throw new Error("This delivery can no longer be claimed");
        }
        if (isRequester) throw new Error("You cannot claim your own delivery");
        break;
      case "start":
        if (!isTransporter || delivery.status !== ACTION_FROM.start) {
          throw new Error("Only the transporter can start transit");
        }
        break;
      case "deliver":
        if (!isTransporter || delivery.status !== ACTION_FROM.deliver) {
          throw new Error("Only the transporter can mark delivery");
        }
        break;
      case "cancel":
        if (!isRequester && !isAdmin) {
          throw new Error("Only the requester can cancel this delivery");
        }
        if (!["pending", "assigned"].includes(delivery.status)) {
          throw new Error("This delivery can no longer be cancelled");
        }
        break;
    }

    const updates: Record<string, unknown> = { status: ACTION_TO[action] };
    if (action === "claim") updates.transporter_id = ctx.userId;

    const { data: updated, error: updErr } = await service
      .from("as_deliveries")
      .update(updates)
      .eq("id", params.id)
      .select()
      .single();
    if (updErr) throw updErr;

    // Notify the other party.
    const otherUserId =
      action === "cancel"
        ? delivery.transporter_id
        : action === "claim"
          ? delivery.requester_id
          : delivery.requester_id;
    if (otherUserId && otherUserId !== ctx.userId) {
      const label =
        action === "claim"
          ? `${ctx.profile.full_name} claimed your delivery job`
          : action === "cancel"
            ? `${ctx.profile.full_name} cancelled a delivery`
            : `Delivery of ${delivery.produce} is now ${ACTION_TO[action].replace("_", " ")}`;
      await ctx.supabase.rpc("as_notify_user", {
        p_user_id: otherUserId,
        p_type: "delivery_update",
        p_title: "Delivery update",
        p_body: `${label} (${delivery.pickup} → ${delivery.destination})`,
        p_link: "/logistics",
      });
    }

    return NextResponse.json({ delivery: updated });
  } catch (e) {
    return toErrorResponse(e);
  }
}
