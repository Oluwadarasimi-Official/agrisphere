import { createClient } from "@/lib/supabase/server";
import { SellerHub, type SellCategory } from "./_components";

export const metadata = { title: "Sell — AgriSphere" };

export default async function SellPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="page">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600">
          Trade
        </p>
        <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-gray-900">
          Sell on AgriSphere
        </h1>
        <div className="mt-6 rounded-[1.75rem] bg-white p-10 text-center shadow-sm">
          <p className="text-5xl">🌾</p>
          <p className="mt-3 text-lg font-bold text-gray-900">
            Sign in to sell your produce
          </p>
          <p className="mt-1 text-gray-500">
            Create listings, manage stock, and track your sales.
          </p>
        </div>
      </div>
    );
  }

  const { data: categories } = await supabase
    .from("as_categories")
    .select("id, name, slug")
    .order("name");

  return (
    <div className="page">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-green-600">
        Trade
      </p>
      <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-gray-900">
        Seller Hub
      </h1>
      <p className="mt-2 text-gray-500">
        Publish listings, manage stock, and control what's visible in the marketplace.
      </p>
      <div className="mt-5">
        <SellerHub categories={(categories ?? []) as SellCategory[]} />
      </div>
    </div>
  );
}
