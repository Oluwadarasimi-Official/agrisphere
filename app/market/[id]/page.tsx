import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import { BuyBox, ChatWithSellerButton, ReviewForm } from "./_components";

export const metadata = { title: "Listing — AgriSphere" };

const PRODUCT_SELECT = [
  "id",
  "seller_id",
  "title",
  "description",
  "price_kobo",
  "unit",
  "stock",
  "image_url",
  "location",
  "is_active",
  "seller:as_profiles!as_products_seller_id_fkey(full_name, location, business_name)",
  "category:as_categories!as_products_category_id_fkey(name, slug)",
].join(",");

interface DetailProduct {
  id: string;
  seller_id: string;
  title: string;
  description: string | null;
  price_kobo: number;
  unit: string;
  stock: number;
  image_url: string | null;
  location: string | null;
  is_active: boolean;
  seller: {
    full_name: string;
    location: string | null;
    business_name: string | null;
  } | null;
  category: { name: string; slug: string } | null;
}

interface ReviewRow {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  buyer_id: string;
  buyer: { full_name: string } | null;
}

export default async function ProductDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("as_products")
    .select(PRODUCT_SELECT)
    .eq("id", params.id)
    .eq("is_active", true)
    .maybeSingle();
  if (!data) notFound();
  const product = data as unknown as DetailProduct;

  const { data: reviews } = await supabase
    .from("as_product_reviews")
    .select(
      "id, rating, comment, created_at, buyer_id, buyer:as_profiles!as_product_reviews_buyer_id_fkey(full_name)"
    )
    .eq("product_id", product.id)
    .order("created_at", { ascending: false });
  const reviewList = (reviews ?? []) as unknown as ReviewRow[];
  const avg =
    reviewList.length > 0
      ? reviewList.reduce((n, r) => n + r.rating, 0) / reviewList.length
      : null;
  const myReview = user
    ? reviewList.find((r) => r.buyer_id === user.id) ?? null
    : null;

  const sellerName =
    product.seller?.business_name || product.seller?.full_name || "Seller";
  const isOwn = user?.id === product.seller_id;

  return (
    <div className="page">
      <Link
        href="/market"
        className="mb-4 inline-block text-sm font-bold text-green-700"
      >
        ← Back to Marketplace
      </Link>

      <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-sm">
        <div className="flex h-56 items-center justify-center bg-[#eef4ee] text-7xl sm:h-72">
          {product.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image_url}
              alt={product.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <span aria-hidden>🌾</span>
          )}
        </div>
        <div className="p-5">
          {product.category && (
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
              {product.category.name}
            </p>
          )}
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-gray-900">
            {product.title}
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-gray-500">
            <span aria-hidden>⊕</span>{" "}
            {product.location || product.seller?.location || "Nigeria"}
            {avg !== null && (
              <span className="ml-2 font-bold text-gray-800">
                <span className="text-amber-500">★</span> {avg.toFixed(1)}
                <span className="font-normal text-gray-500">
                  {" "}
                  ({reviewList.length})
                </span>
              </span>
            )}
          </p>
          <p className="mt-3 text-3xl font-extrabold text-green-700">
            {formatNaira(product.price_kobo)}
            <span className="text-base font-bold"> / {product.unit}</span>
          </p>
          {product.stock <= 0 ? (
            <p className="mt-1 text-sm font-bold text-red-600">Out of stock</p>
          ) : product.stock <= 5 ? (
            <p className="mt-1 text-sm font-bold text-amber-600">
              Only {product.stock} left in stock
            </p>
          ) : null}
        </div>
      </div>

      {/* Seller card */}
      <div className="mt-4 rounded-[1.75rem] bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
          Seller
        </p>
        <div className="mt-2 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-xl font-extrabold text-green-800">
            {sellerName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-bold text-gray-900">{sellerName}</p>
            <p className="text-sm text-gray-500">
              {product.seller?.location || "Nigeria"}
            </p>
          </div>
        </div>
        {!isOwn && user && (
          <div className="mt-4">
            <ChatWithSellerButton sellerId={product.seller_id} sellerName={sellerName} />
          </div>
        )}
        {isOwn && (
          <Link
            href="/sell"
            className="mt-4 block rounded-full bg-gray-100 py-3 text-center text-[15px] font-bold text-gray-700"
          >
            This is your listing — manage it in Seller Hub
          </Link>
        )}
      </div>

      {/* Buy box */}
      {!isOwn && (
        <div className="mt-4">
          <BuyBox productId={product.id} title={product.title} stock={product.stock} />
        </div>
      )}

      {/* Description */}
      {product.description && (
        <div className="mt-4 rounded-[1.75rem] bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-green-700">
            Description
          </p>
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-gray-700">
            {product.description}
          </p>
        </div>
      )}

      {/* Reviews */}
      <div className="mt-4">
        <h2 className="mb-3 text-xl font-extrabold text-gray-900">
          Reviews ({reviewList.length})
        </h2>
        {reviewList.length === 0 ? (
          <p className="rounded-[1.75rem] bg-white p-5 text-center text-gray-500 shadow-sm">
            No reviews yet — be the first to rate this product.
          </p>
        ) : (
          <div className="space-y-3">
            {reviewList.map((r) => (
              <div key={r.id} className="rounded-[1.75rem] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-gray-900">
                    {r.buyer?.full_name || "Buyer"}
                  </p>
                  <p className="text-amber-500" aria-label={`${r.rating} out of 5 stars`}>
                    {"★".repeat(r.rating)}
                    <span className="text-gray-300">{"★".repeat(5 - r.rating)}</span>
                  </p>
                </div>
                {r.comment && (
                  <p className="mt-1.5 text-[15px] text-gray-700">{r.comment}</p>
                )}
                <p className="mt-1.5 text-xs text-gray-400">
                  {new Date(r.created_at).toLocaleDateString("en-NG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
        {user && !isOwn && (
          <div className="mt-4">
            <ReviewForm
              productId={product.id}
              existing={
                myReview
                  ? { rating: myReview.rating, comment: myReview.comment }
                  : null
              }
            />
          </div>
        )}
        {!user && (
          <p className="mt-4 rounded-[1.75rem] bg-white p-5 text-center text-sm text-gray-500 shadow-sm">
            Sign in to leave a review.
          </p>
        )}
      </div>
    </div>
  );
}
