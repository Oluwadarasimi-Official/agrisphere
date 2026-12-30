import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { nairaToKobo } from "@/lib/money";
import { SERVICE_CATEGORIES } from "@/lib/services-logistics";

/**
 * GET /api/services?q=&cat=&all=1
 * Public: active listings. ?q= matches title/description. ?cat= filters category.
 * ?all=1 returns everything but requires admin (used by admin dashboard).
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createClient();
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const cat = searchParams.get("cat")?.trim() ?? "";
    const all = searchParams.get("all") === "1";

    let query = supabase
      .from("as_services")
      .select(
        "id, title, category, description, price_kobo, price_unit, location, is_active, provider_id, created_at, provider:as_profiles!as_services_provider_id_fkey(full_name)"
      )
      .order("created_at", { ascending: false });

    if (all) {
      // Admin-only full listing (RLS would otherwise hide inactive rows).
      try {
        const ctx = await requireApiUser();
        if (ctx.profile.role !== "admin") {
          return NextResponse.json({ error: "Admin only" }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Admin only" }, { status: 403 });
      }
    } else {
      query = query.eq("is_active", true);
    }

    if (cat) query = query.eq("category", cat);
    if (q) {
      const escaped = q.replace(/[%_]/g, "");
      query = query.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ services: data ?? [] });
  } catch (e) {
    return toErrorResponse(e);
  }
}

/** POST /api/services — any signed-in user becomes a provider by listing. */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json();

    const title = String(body.title ?? "").trim();
    const category = String(body.category ?? "").trim();
    if (!title) throw new Error("Title is required");
    if (!(SERVICE_CATEGORIES as readonly string[]).includes(category)) {
      throw new Error("Please choose a valid category");
    }
    const price_kobo = nairaToKobo(body.price_naira ?? 0);
    const price_unit = String(body.price_unit ?? "per job").trim() || "per job";
    const description =
      body.description != null && String(body.description).trim()
        ? String(body.description).trim()
        : null;
    const location =
      body.location != null && String(body.location).trim()
        ? String(body.location).trim()
        : null;

    const { data, error } = await ctx.supabase
      .from("as_services")
      .insert({
        provider_id: ctx.userId,
        title,
        category,
        description,
        price_kobo,
        price_unit,
        location,
        is_active: body.is_active !== false,
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ service: data }, { status: 201 });
  } catch (e) {
    return toErrorResponse(e);
  }
}
