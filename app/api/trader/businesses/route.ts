import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

/**
 * GET /api/trader/businesses → { businesses: [{ id, name, location, role, created_at }] }
 * POST /api/trader/businesses { name, location } → creates business + owner membership
 */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    const { data, error } = await ctx.supabase
      .from("as_business_members")
      .select("role, as_businesses(id, name, location, created_at)")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    const businesses = (data ?? [])
      .filter((m) => m.as_businesses)
      .map((m) => ({
        ...(m.as_businesses as unknown as {
          id: string;
          name: string;
          location: string | null;
          created_at: string;
        }),
        role: m.role as string,
      }));
    return NextResponse.json({ businesses });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const location = String(body.location ?? "").trim();
    if (!name) throw new Error("Business name is required");
    if (name.length > 120) throw new Error("Business name is too long");

    const { data: biz, error: bizErr } = await ctx.supabase
      .from("as_businesses")
      .insert({ owner_id: ctx.userId, name, location: location || null })
      .select("id, name, location, created_at")
      .single();
    if (bizErr || !biz) throw new Error(bizErr?.message ?? "Could not create business");

    const { error: memErr } = await ctx.supabase
      .from("as_business_members")
      .insert({ business_id: biz.id, user_id: ctx.userId, role: "owner" });
    if (memErr) throw new Error(memErr.message);

    return NextResponse.json({ business: { ...biz, role: "owner" } }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
