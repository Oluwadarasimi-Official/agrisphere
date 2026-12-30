import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";
import { validateProductInput, PRODUCT_SELECT } from "./validation";

const PAGE_SIZE_DEFAULT = 24;
const PAGE_SIZE_MAX = 60;

/**
 * GET /api/products — public product listing.
 * Query params: q (search), cat (category slug), sort (new|price_asc|price_desc),
 * ids (comma-separated ids, for cart hydration), mine=1 (seller's own listings),
 * page, pageSize.
 */
export async function GET(req: NextRequest) {
  try {
    const supabase = createClient();
    const sp = req.nextUrl.searchParams;

    const q = (sp.get("q") ?? "").replace(/[%_(),]/g, "").trim().slice(0, 100);
    const cat = (sp.get("cat") ?? "").trim().slice(0, 100);
    const sort = sp.get("sort") ?? "new";
    const idsParam = (sp.get("ids") ?? "").trim();
    const mine = sp.get("mine") === "1";
    const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(
      PAGE_SIZE_MAX,
      Math.max(1, parseInt(sp.get("pageSize") ?? String(PAGE_SIZE_DEFAULT), 10) || PAGE_SIZE_DEFAULT)
    );

    let sellerId: string | null = null;
    if (mine) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: "Not signed in" }, { status: 401 });
      }
      sellerId = user.id;
    }

    let query = supabase.from("as_products").select(PRODUCT_SELECT, { count: "exact" });

    if (sellerId) {
      query = query.eq("seller_id", sellerId);
    } else if (!idsParam) {
      // Public listing only shows active products; explicit id lookups (cart)
      // return whatever is found so the client can flag unavailable items.
      query = query.eq("is_active", true);
    }

    if (q) {
      query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
    }

    if (cat) {
      const { data: category } = await supabase
        .from("as_categories")
        .select("id")
        .eq("slug", cat)
        .maybeSingle();
      if (!category) {
        return NextResponse.json({ items: [], total: 0, page, pageSize });
      }
      query = query.eq("category_id", category.id);
    }

    if (idsParam) {
      const ids = idsParam
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^[0-9a-f-]{36}$/i.test(s))
        .slice(0, 100);
      if (ids.length === 0) {
        return NextResponse.json({ items: [], total: 0, page: 1, pageSize });
      }
      query = query.in("id", ids);
    }

    switch (sort) {
      case "price_asc":
        query = query.order("price_kobo", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price_kobo", { ascending: false });
        break;
      default:
        query = query.order("created_at", { ascending: false });
    }

    const from = (page - 1) * pageSize;
    const { data, error, count } = await query.range(from, from + pageSize - 1);
    if (error) throw error;

    return NextResponse.json({
      items: data ?? [],
      total: count ?? 0,
      page,
      pageSize,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * POST /api/products — signed-in user creates a listing.
 * price_kobo must be sent as INTEGER kobo (the client converts naira → kobo).
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = (await req.json()) as Record<string, unknown>;
    const fields = validateProductInput(body);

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
      .insert({ ...fields, seller_id: ctx.userId })
      .select("id")
      .single();
    if (error) throw error;

    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
