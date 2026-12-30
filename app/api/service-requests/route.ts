import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * GET /api/service-requests
 * Returns both views the requests page needs:
 * - asRequester: requests I made (with the service title)
 * - asProvider: requests placed on MY services (with requester name)
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();

    const { data: asRequester, error: err1 } = await ctx.supabase
      .from("as_service_requests")
      .select(
        "id, service_id, requester_id, details, preferred_date, status, created_at, service:as_services!as_service_requests_service_id_fkey(id, title)"
      )
      .eq("requester_id", ctx.userId)
      .order("created_at", { ascending: false });
    if (err1) throw err1;

    const { data: myServices, error: err2 } = await ctx.supabase
      .from("as_services")
      .select("id")
      .eq("provider_id", ctx.userId);
    if (err2) throw err2;

    const serviceIds = (myServices ?? []).map((s) => s.id);
    let asProvider: unknown[] = [];
    if (serviceIds.length > 0) {
      const { data, error } = await ctx.supabase
        .from("as_service_requests")
        .select(
          "id, service_id, requester_id, details, preferred_date, status, created_at, service:as_services!as_service_requests_service_id_fkey(id, title), requester:as_profiles!as_service_requests_requester_id_fkey(full_name)"
        )
        .in("service_id", serviceIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      asProvider = data ?? [];
    }

    return NextResponse.json({
      asRequester: asRequester ?? [],
      asProvider,
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/**
 * POST /api/service-requests { serviceId, details, preferredDate }
 * requester = current user; provider gets a notification.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json();
    const serviceId = String(body.serviceId ?? "").trim();
    if (!serviceId) throw new Error("Service is required");

    const { data: service, error: svcErr } = await ctx.supabase
      .from("as_services")
      .select("id, title, provider_id, is_active")
      .eq("id", serviceId)
      .single();
    if (svcErr || !service) throw new Error("Service not found");
    if (!service.is_active) throw new Error("This service is no longer active");
    if (service.provider_id === ctx.userId) {
      throw new Error("You cannot request your own service");
    }

    const details =
      body.details != null && String(body.details).trim()
        ? String(body.details).trim()
        : null;
    const preferredDate =
      body.preferredDate != null && String(body.preferredDate).trim()
        ? String(body.preferredDate).trim()
        : null;

    const { data, error } = await ctx.supabase
      .from("as_service_requests")
      .insert({
        service_id: serviceId,
        requester_id: ctx.userId,
        details,
        preferred_date: preferredDate,
      })
      .select()
      .single();
    if (error) throw error;

    // Notify the provider (SECURITY DEFINER RPC bypasses notification RLS).
    await ctx.supabase.rpc("as_notify_user", {
      p_user_id: service.provider_id,
      p_type: "service_request",
      p_title: "New service request",
      p_body: `${ctx.profile.full_name} requested "${service.title}"`,
      p_link: "/services/requests",
    });

    return NextResponse.json({ request: data }, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}
