import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import { AsPage, Card, PrimaryButton, SecondaryButton } from "@/lib/as-ui";
import RequestForm from "./RequestForm";

export const metadata = { title: "Service — AgriSphere" };

export default async function ServiceDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: service } = await supabase
    .from("as_services")
    .select(
      "id, title, category, description, price_kobo, price_unit, location, is_active, provider_id, created_at, provider:as_profiles!as_services_provider_id_fkey(full_name)"
    )
    .eq("id", params.id)
    .single();

  if (!service) notFound();

  const isOwner = user?.id === service.provider_id;
  const isAdmin =
    user?.id != null &&
    (await supabase
      .from("as_profiles")
      .select("role")
      .eq("id", user.id)
      .single()
    ).data?.role === "admin";

  if (!service.is_active && !isOwner && !isAdmin) notFound();

  const provider = service.provider as unknown as {
    full_name?: string | null;
  } | null;

  return (
    <AsPage>
      <Link
        href="/services"
        className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-bold text-neutral-800"
      >
        ← All services
      </Link>

      <Card className="mt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#0c8a4a]">
          {service.category}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-neutral-900">
          {service.title}
        </h1>
        {service.description && (
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-neutral-600">
            {service.description}
          </p>
        )}

        <div className="mt-5 rounded-[1.5rem] bg-[#f2faf4] p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-400">
            Price
          </p>
          <p className="mt-1 text-3xl font-extrabold text-[#0c8a4a]">
            {formatNaira(service.price_kobo)}{" "}
            <span className="text-base font-bold text-neutral-400">
              / {service.price_unit}
            </span>
          </p>
          <div className="mt-3 space-y-1 text-sm text-neutral-600">
            <p>👤 Provider: <span className="font-bold text-neutral-900">{provider?.full_name ?? "Provider"}</span></p>
            <p>📍 Location: <span className="font-bold text-neutral-900">{service.location ?? "Not specified"}</span></p>
          </div>
        </div>

        {isOwner && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/services/manage">
              <SecondaryButton className="!py-2.5 !px-5 !text-sm">
                ✏️ Edit in my listings
              </SecondaryButton>
            </Link>
            <Link href="/services/requests">
              <SecondaryButton className="!py-2.5 !px-5 !text-sm">
                📥 Requests for my services
              </SecondaryButton>
            </Link>
          </div>
        )}
      </Card>

      {!isOwner && (
        <div className="mt-4">
          <RequestForm serviceId={service.id} />
        </div>
      )}
    </AsPage>
  );
}
