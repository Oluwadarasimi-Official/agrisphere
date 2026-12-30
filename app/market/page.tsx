import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatNairaShort } from "@/lib/money";
import { MarketFilters, WishlistHeart, type CategoryChip } from "./_components";
import { isDemoAuthor, DEMO_BADGE_CLASS } from "@/lib/demo";

export const metadata = { title: "Marketplace — AgriSphere" };

interface MarketProduct {
  id: string;
  title: string;
  price_kobo: number;
  unit: string;
  stock: number;
  location: string | null;
  image_url: string | null;
  seller_id: string;
  seller: {
    full_name: string;
    location: string | null;
    business_name: string | null;
  } | null;
  category: { name: string; slug: string } | null;
}

const PRODUCT_SELECT = [
  "id",
  "title",
  "price_kobo",
  "unit",
  "stock",
  "location",
  "image_url",
  "seller_id",
  "seller:as_profiles!as_products_seller_id_fkey(full_name, location, business_name)",
  "category:as_categories!as_products_category_id_fkey(name, slug)",
].join(",");

function ProductCard({
  p,
  avgRating,
}: {
  p: MarketProduct;
  avgRating: number | null;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-sm">
      <div className="relative flex h-36 items-center justify-center bg-[#eef4ee] text-5xl sm:h-44">
        {p.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.image_url}
            alt={p.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <span aria-hidden>🌾</span>
        )}
        <span className="absolute right-2.5 top-2.5">
          <WishlistHeart productId={p.id} title={p.title} />
        </span>
        {p.stock <= 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold text-white">
            Out of stock
          </span>
        )}
        {p.stock > 0 && p.stock <= 5 && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-bold text-white">
            Only {p.stock} left
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        {p.category && (
          <span className="text-xs font-bold uppercase tracking-widest text-green-700">
            {p.category.name}
          </span>
        )}
        <h3 className="mt-1 line-clamp-2 text-[17px] font-bold leading-snug text-gray-900">
          {p.title}{" "}
          {isDemoAuthor(p.seller_id) && (
            <span className={DEMO_BADGE_CLASS}>Demo</span>
          )}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
          <span aria-hidden>⊕</span> {p.location || p.seller?.location || "Nigeria"}
        </p>
        <p className="mt-2 flex items-center justify-between">
          <span className="text-[17px] font-extrabold text-green-700">
            {formatNairaShort(p.price_kobo)}
            <span className="font-bold"> / {p.unit}</span>
          </span>
          {avgRating !== null && (
            <span className="text-sm font-bold text-gray-800">
              <span className="text-amber-500">★</span> {avgRating.toFixed(1)}
            </span>
          )}
        </p>
        <Link
          href={`/market/${p.id}`}
          className="mt-3 block rounded-full bg-green-700 py-3 text-center text-[15px] font-bold text-white transition active:scale-[0.98]"
        >
          View listing
        </Link>
      </div>
    </div>
  );
}

export default async function MarketPage({
  searchParams,
}: {
  searchParams?: { q?: string; cat?: string; sort?: string; instock?: string };
}) {
  const supabase = createClient();
  const q = (searchParams?.q ?? "").replace(/[%_(),]/g, "").trim().slice(0, 100);
  const cat = (searchParams?.cat ?? "").trim();
  const sort = searchParams?.sort ?? "new";
  const inStockOnly = searchParams?.instock === "1";

  const { data: categories } = await supabase
    .from("as_categories")
    .select("id, name, slug")
    .order("name");

  let query = supabase
    .from("as_products")
    .select(PRODUCT_SELECT, { count: "exact" })
    .eq("is_active", true);

  if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
  if (inStockOnly) query = query.gt("stock", 0);

  if (cat) {
    const { data: category } = await supabase
      .from("as_categories")
      .select("id")
      .eq("slug", cat)
      .maybeSingle();
    if (category) query = query.eq("category_id", category.id);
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

  const { data: rows, count } = await query.limit(60);
  const products = (rows ?? []) as unknown as MarketProduct[];

  // Average ratings for the visible products.
  const ratings = new Map<string, number | null>();
  if (products.length > 0) {
    const { data: revs } = await supabase
      .from("as_product_reviews")
      .select("product_id, rating")
      .in(
        "product_id",
        products.map((p) => p.id)
      );
    const sums = new Map<string, { total: number; n: number }>();
    for (const r of revs ?? []) {
      const pid = r.product_id as string;
      const s = sums.get(pid) ?? { total: 0, n: 0 };
      s.total += r.rating as number;
      s.n += 1;
      sums.set(pid, s);
    }
    for (const [pid, s] of Array.from(sums.entries())) ratings.set(pid, s.total / s.n);
  }

  return (
    <div className="page">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600">
        Trade
      </p>
      <h1 className="mt-1 text-5xl font-extrabold tracking-tight text-gray-900">
        Marketplace
      </h1>
      <p className="mt-2 text-[17px] text-gray-500">
        {count ?? products.length} listing{(count ?? products.length) === 1 ? "" : "s"} available
      </p>

      <div className="mt-5">
        <Suspense>
          <MarketFilters categories={(categories ?? []) as CategoryChip[]} initialQ={q} />
        </Suspense>
      </div>

      {products.length === 0 ? (
        <div className="mt-6 rounded-[1.75rem] bg-white p-10 text-center shadow-sm">
          <p className="text-5xl">🌱</p>
          <p className="mt-3 text-lg font-bold text-gray-900">No products found</p>
          <p className="mt-1 text-gray-500">
            {q
              ? `Nothing matches “${q}”. Try a different search.`
              : "Check back soon — new listings arrive daily."}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} p={p} avgRating={ratings.get(p.id) ?? null} />
          ))}
        </div>
      )}
    </div>
  );
}
