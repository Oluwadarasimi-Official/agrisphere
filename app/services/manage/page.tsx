import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AsPage, Eyebrow, PageTitle, Subtitle, Card } from "@/lib/as-ui";
import ManageClient from "./ManageClient";

export const metadata = { title: "My service listings — AgriSphere" };

export default async function ManageServicesPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <AsPage>
        <Card className="py-10 text-center">
          <p className="text-4xl">🔒</p>
          <p className="mt-3 text-lg font-extrabold text-neutral-900">
            Sign in required
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Sign in to list and manage your services.
          </p>
        </Card>
      </AsPage>
    );
  }

  const { data } = await supabase
    .from("as_services")
    .select(
      "id, title, category, description, price_kobo, price_unit, location, is_active, provider_id, created_at"
    )
    .eq("provider_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <AsPage>
      <Eyebrow>Provider hub</Eyebrow>
      <PageTitle>My Services</PageTitle>
      <Subtitle>
        List the services you offer and manage incoming requests.
      </Subtitle>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/services"
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-bold text-neutral-800"
        >
          ← Browse services
        </Link>
        <Link
          href="/services/requests"
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-bold text-neutral-800"
        >
          📥 Incoming requests
        </Link>
      </div>
      <div className="mt-5">
        <ManageClient initial={data ?? []} />
      </div>
    </AsPage>
  );
}
