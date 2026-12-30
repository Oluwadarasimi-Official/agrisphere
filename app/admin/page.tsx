import { requireApiUser, requireRole } from "@/lib/auth";
import { AsPage, Card } from "@/lib/as-ui";
import AdminDashboard from "./AdminDashboard";

export const metadata = { title: "Admin Dashboard — AgriSphere" };

/** Server-side role gate: only admins ever see the dashboard. */
export default async function AdminPage() {
  try {
    const ctx = await requireApiUser();
    requireRole(ctx, ["admin"]);
  } catch {
    return (
      <AsPage>
        <Card className="mx-auto mt-10 max-w-md py-12 text-center">
          <p className="text-4xl">🔒</p>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-neutral-900">
            Access denied
          </p>
          <p className="mx-auto mt-2 max-w-xs text-sm text-neutral-500">
            This area is for AgriSphere admins only. If you believe this is a
            mistake, contact the platform team.
          </p>
        </Card>
      </AsPage>
    );
  }

  return <AdminDashboard />;
}
