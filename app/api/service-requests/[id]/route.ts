import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import type { ServiceRequestStatus } from "@/lib/services-logistics";

const VALID_STATUSES: ServiceRequestStatus[] = [
  "pending",
  "accepted",
  "completed",
  "cancelled",
];

/**
 * Allowed transitions:
 * - provider: pending → accepted | cancelled; accepted → completed | cancelled
 * - requester: pending → cancelled; accepted → cancelled
 */
function isTransitionAllowed(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
  isProvider: boolean,
  isRequester: boolean
): boolean {
  if (from === to) return false;
  if (isProvider) {
    if (from === "pending" && (to === "accepted" || to === "cancelled")) return true;
    if (from === "accepted" && (to === "completed" || to === "cancelled"))
      return true;
  }
  if (isRequester) {
    if ((from === "pending" || from === "accepted") && to === "cancelled")
      return true;
  }
  return false;
}

/** PATCH /api/service-requests/:id { status } */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json();
    const status = String(body.status ?? "") as ServiceRequestStatus;
    if (!VALID_STATUSES.includes(status)) throw new Error("Invalid status");

    const { data: request, error } = await ctx.supabase
      .from("as_service_requests")
      .select(
        "id, service_id, requester_id, status, service:as_services!as_service_requests_service_id_fkey(id, title, provider_id)"
      )
      .eq("id", params.id)
      .single();
    if (error || !request) throw new Error("Request not found");

    const service = request.service as unknown as {
      id: string;
      title: string;
      provider_id: string;
    } | null;
    const isAdmin = ctx.profile.role === "admin";
    const isProvider = service?.provider_id === ctx.userId || isAdmin;
    const isRequester = request.requester_id === ctx.userId;

    if (!isTransitionAllowed(request.status, status, isProvider, isRequester)) {
      throw new Error("This status change is not allowed");
    }

    const { data: updated, error: updErr } = await ctx.supabase
      .from("as_service_requests")
      .update({ status })
      .eq("id", params.id)
      .select()
      .single();
    if (updErr) throw updErr;

    // Notify the other party.
    const actedAsProvider = service?.provider_id === ctx.userId || isAdmin;
    const notifyUserId = actedAsProvider
      ? request.requester_id
      : service?.provider_id;
    if (notifyUserId && notifyUserId !== ctx.userId) {
      await ctx.supabase.rpc("as_notify_user", {
        p_user_id: notifyUserId,
        p_type: "service_request_update",
        p_title: "Service request updated",
        p_body: `"${service?.title ?? "A service request"}" is now ${status}`,
        p_link: "/services/requests",
      });
    }

    return NextResponse.json({ request: updated });
  } catch (e) {
    return toErrorResponse(e);
  }
}
