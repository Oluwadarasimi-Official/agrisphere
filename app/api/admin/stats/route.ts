import { NextResponse } from "next/server";
import { requireApiUser, requireRole, toErrorResponse } from "@/lib/auth";

/** GET /api/admin/stats — platform overview numbers (admin only). */
export async function GET() {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);

    const tables = [
      "as_profiles",
      "as_products",
      "as_orders",
      "as_posts",
      "as_courses",
      "as_services",
    ] as const;

    const counts: Record<string, number> = {};
    for (const table of tables) {
      const { count, error } = await ctx.supabase
        .from(table)
        .select("id", { count: "exact", head: true });
      if (error) throw error;
      counts[table] = count ?? 0;
    }

    // GMV: sum of order subtotals, excluding cancelled orders.
    const { data: orders, error: gmvErr } = await ctx.supabase
      .from("as_orders")
      .select("subtotal_kobo")
      .neq("status", "cancelled");
    if (gmvErr) throw gmvErr;
    const gmv_kobo = (orders ?? []).reduce(
      (sum, o) => sum + Number(o.subtotal_kobo ?? 0),
      0
    );

    return NextResponse.json({
      users: counts.as_profiles,
      products: counts.as_products,
      orders: counts.as_orders,
      posts: counts.as_posts,
      courses: counts.as_courses,
      services: counts.as_services,
      gmv_kobo,
    });
  } catch (e) {
    return toErrorResponse(e);
  }
}
