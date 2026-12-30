import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatNairaShort } from "@/lib/money";
import { AsPage, Eyebrow, PageTitle, Subtitle, Card, PrimaryButton, EmptyState } from "@/lib/as-ui";
import ServiceSearch from "./ServiceSearch";

export const metadata = { title: "Agricultural Services — AgriSphere" };

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: { q?: string; cat?: string };
}) {
  const supabase = createClient();
  const q = (searchParams.q ?? "").trim();
  const cat = (searchParams.cat ?? "").trim();

  let query = supabase
    .from("as_services")
    .select(
      "id, title, category, description, price_kobo, price_unit, location, provider:as_profiles!as_services_provider_id_fkey(full_name)"
    )
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (cat) query = query.eq("category", cat);
  if (q) {
    const escaped = q.replace(/[%_]/g, "");
    query = query.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`);
  }

  const { data: services } = await query;
  const list = services ?? [];

  return (
    <AsPage>
      <Eyebrow>Services</Eyebrow>
      <PageTitle>Agricultural Services</PageTitle>
      <Subtitle>
        Hire trusted providers for tractor work, soil testing, veterinary care
        and more.
      </Subtitle>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href="/services/manage"
          className="inline-flex items-center gap-2 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-green-900/20"
        >
          ➕ List a service
        </Link>
        <Link
          href="/services/requests"
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-bold text-neutral-800"
        >
          📨 My requests
        </Link>
      </div>

      <div className="mt-5">
        <ServiceSearch />
      </div>

      <p className="mt-4 text-sm font-semibold text-neutral-500">
        {list.length} {list.length === 1 ? "service" : "services"} available
      </p>

      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            emoji="🛠️"
            title="No services found"
            body="Try a different search, or be the first to list one."
          />
          <div className="mt-4">
            <Link href="/services/manage">
              <PrimaryButton className="w-full">➕ List a service</PrimaryButton>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {list.map((s) => {
            const provider = s.provider as unknown as {
              full_name?: string | null;
            } | null;
            return (
              <Card key={s.id} className="flex flex-col">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c8a4a]">
                  {s.category}
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-neutral-900">
                  {s.title}
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  📍 {s.location ?? "Location not specified"}
                </p>
                {s.description && (
                  <p className="mt-2 line-clamp-2 text-sm text-neutral-500">
                    {s.description}
                  </p>
                )}
                <p className="mt-2 text-lg font-extrabold text-[#0c8a4a]">
                  {formatNairaShort(s.price_kobo)}{" "}
                  <span className="text-sm font-bold text-neutral-400">
                    / {s.price_unit}
                  </span>
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  👤 {provider?.full_name ?? "Provider"}
                </p>
                <Link href={`/services/${s.id}`} className="mt-4 block">
                  <PrimaryButton className="w-full">View service</PrimaryButton>
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </AsPage>
  );
}
