"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AsPage,
  Eyebrow,
  PageTitle,
  Subtitle,
  Card,
  SecondaryButton,
  DangerButton,
  Chip,
  StatusPill,
  EmptyState,
} from "@/lib/as-ui";
import { formatNaira } from "@/lib/money";
import { formatDate } from "@/lib/services-logistics";
import { createClient } from "@/lib/supabase/client";
import type { Role } from "@/lib/types";

type Tab =
  | "overview"
  | "users"
  | "marketplace"
  | "community"
  | "content"
  | "audit";

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "📊 Overview" },
  { key: "users", label: "👥 Users" },
  { key: "marketplace", label: "🏪 Marketplace" },
  { key: "community", label: "💬 Community" },
  { key: "content", label: "📚 Courses & Services" },
  { key: "audit", label: "🧾 Audit log" },
];

const ROLES: Role[] = ["farmer", "trader", "buyer", "technician", "admin"];

/* ---------- API response shapes ---------- */

interface Stats {
  users: number;
  products: number;
  orders: number;
  posts: number;
  courses: number;
  services: number;
  gmv_kobo: number;
}

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
}

interface ProductRow {
  id: string;
  title: string;
  price_kobo: number;
  unit: string;
  stock: number;
  is_active: boolean;
  location: string | null;
  created_at: string;
  seller?: { full_name: string | null } | null;
}

interface ReportRow {
  id: string;
  post_id: string;
  reason: string;
  status: string;
  created_at: string;
  reporter?: { full_name: string | null } | null;
  post?: {
    id: string;
    body: string;
    type: string;
    created_at: string;
    author?: { full_name: string | null } | null;
  } | null;
}

interface CourseRow {
  id: string;
  title: string;
  category: string;
  level: string;
  is_published: boolean;
  created_at: string;
}

interface ServiceRowAdmin {
  id: string;
  title: string;
  category: string;
  is_active: boolean;
  created_at: string;
  provider?: { full_name: string | null } | null;
}

interface AuditEntry {
  id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  actor?: { full_name: string | null } | null;
}

/* ---------- small helpers ---------- */

async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Request failed");
  return body as T;
}

async function apiPatch(url: string, payload: Record<string, unknown>) {
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? "Request failed");
  return body;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return (
    d.toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }) +
    ", " +
    d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <div className="mt-4 rounded-[1.5rem] border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-semibold text-red-800">
      ⚠️ {message}
    </div>
  );
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <Card className="text-center">
      <p className="text-4xl font-extrabold tracking-tight text-[#0c8a4a]">
        {value}
      </p>
      <p className="mt-1 text-sm font-semibold text-neutral-500">{label}</p>
    </Card>
  );
}

/* ================= OVERVIEW ================= */

function OverviewTab() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await apiGet<Stats>("/api/admin/stats");
      setStats(body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-[2rem] bg-emerald-900/10"
          />
        ))}
      </div>
    );
  }
  if (error) return <ErrorNote message={error} />;
  if (!stats) return null;

  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard value={stats.users.toLocaleString()} label="Users" />
        <StatCard value={stats.products.toLocaleString()} label="Products" />
        <StatCard value={stats.orders.toLocaleString()} label="Orders" />
        <StatCard value={stats.posts.toLocaleString()} label="Posts" />
        <StatCard value={stats.courses.toLocaleString()} label="Courses" />
        <StatCard value={stats.services.toLocaleString()} label="Services" />
      </div>
      <div className="mt-4">
        <Card className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c8a4a]">
            Gross merchandise value
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-neutral-900">
            {formatNaira(stats.gmv_kobo)}
          </p>
          <p className="mt-1 text-sm font-semibold text-neutral-500">
            Sum of all non-cancelled order values
          </p>
        </Card>
      </div>
    </div>
  );
}

/* ================= USERS ================= */

function UsersTab() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await apiGet<{ users: AdminUser[] }>("/api/admin/users");
      setUsers(body.users);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function changeRole(user: AdminUser, role: Role) {
    if (role === user.role) return;
    if (
      !window.confirm(
        `Change ${user.full_name}'s role from ${user.role} to ${role}?`
      )
    ) {
      return;
    }
    setBusyId(user.id);
    setError(null);
    try {
      await apiPatch("/api/admin/users", { userId: user.id, role });
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role } : u))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Role change failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading)
    return (
      <div className="mt-4 h-64 animate-pulse rounded-[2rem] bg-emerald-900/10" />
    );

  return (
    <div className="mt-4">
      {error && <ErrorNote message={error} />}
      {users.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            emoji="👥"
            title="No users yet"
            body="Registered users will appear here."
          />
        </div>
      ) : (
        <Card className="mt-4 overflow-x-auto p-3 sm:p-4">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-400">
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Role</th>
                <th className="px-3 py-3">Joined</th>
                <th className="px-3 py-3">Change role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr
                  key={u.id}
                  className="border-b border-neutral-50 last:border-0"
                >
                  <td className="px-3 py-3 font-extrabold text-neutral-900">
                    {u.full_name}
                  </td>
                  <td className="px-3 py-3 text-neutral-500">{u.email}</td>
                  <td className="px-3 py-3">
                    <StatusPill status={u.role} />
                  </td>
                  <td className="px-3 py-3 text-neutral-500">
                    {formatDate(u.created_at)}
                  </td>
                  <td className="px-3 py-3">
                    <select
                      className="rounded-full border border-neutral-200 bg-white px-3 py-2 text-sm font-bold text-neutral-800 outline-none focus:border-green-500"
                      value={u.role}
                      disabled={busyId === u.id}
                      onChange={(e) =>
                        changeRole(u, e.target.value as Role)
                      }
                      aria-label={`Change role for ${u.full_name}`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <p className="mt-3 text-xs text-neutral-400">
        The last remaining admin cannot be demoted — the server enforces this.
      </p>
    </div>
  );
}

/* ================= MARKETPLACE ================= */

function MarketplaceTab() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: qErr } = await supabase
        .from("as_products")
        .select(
          "id, title, price_kobo, unit, stock, is_active, location, created_at, seller:as_profiles!as_products_seller_id_fkey(full_name)"
        )
        .order("created_at", { ascending: false })
        .limit(300);
      if (qErr) throw qErr;
      setProducts((data ?? []) as unknown as ProductRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(p: ProductRow) {
    setBusyId(p.id);
    setError(null);
    try {
      await apiPatch(`/api/admin/products/${p.id}`, {
        is_active: !p.is_active,
      });
      setProducts((prev) =>
        prev.map((x) => (x.id === p.id ? { ...x, is_active: !x.is_active } : x))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(p: ProductRow) {
    if (
      !window.confirm(
        `Permanently delete "${p.title}"? This cannot be undone.`
      )
    ) {
      return;
    }
    setBusyId(p.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Delete failed");
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading)
    return (
      <div className="mt-4 h-64 animate-pulse rounded-[2rem] bg-emerald-900/10" />
    );

  return (
    <div className="mt-4">
      {error && <ErrorNote message={error} />}
      {products.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            emoji="🏪"
            title="No products yet"
            body="Marketplace listings will appear here for moderation."
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {products.map((p) => (
            <Card key={p.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-extrabold tracking-tight text-neutral-900">
                  {p.title}
                </h3>
                <StatusPill status={p.is_active ? "active" : "inactive"} />
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                👤 {p.seller?.full_name ?? "Seller"}
                {p.location ? ` · 📍 ${p.location}` : ""}
              </p>
              <p className="mt-2 text-lg font-extrabold text-[#0c8a4a]">
                {formatNaira(p.price_kobo)}{" "}
                <span className="text-sm font-bold text-neutral-400">
                  / {p.unit}
                </span>
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Stock: {p.stock} · Listed {formatDate(p.created_at)}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <SecondaryButton
                  className="!px-4 !py-2 !text-xs"
                  onClick={() => toggleActive(p)}
                  disabled={busyId === p.id}
                >
                  {busyId === p.id
                    ? "Updating…"
                    : p.is_active
                      ? "⏸ Deactivate"
                      : "▶ Activate"}
                </SecondaryButton>
                <DangerButton
                  className="!px-4 !py-2 !text-xs"
                  onClick={() => remove(p)}
                  disabled={busyId === p.id}
                >
                  {busyId === p.id ? "Deleting…" : "🗑 Delete"}
                </DangerButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= COMMUNITY (reports) ================= */

function CommunityTab() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await apiGet<{ reports: ReportRow[] }>(
        "/api/admin/reports?status=open"
      );
      setReports(body.reports);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReport(r: ReportRow, action: "dismiss" | "remove") {
    if (
      action === "remove" &&
      !window.confirm(
        "Remove this post permanently? This cannot be undone."
      )
    ) {
      return;
    }
    setBusyId(r.id);
    setError(null);
    try {
      await apiPatch(`/api/admin/reports/${r.id}`, { action });
      setReports((prev) => prev.filter((x) => x.id !== r.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading)
    return (
      <div className="mt-4 h-64 animate-pulse rounded-[2rem] bg-emerald-900/10" />
    );

  return (
    <div className="mt-4">
      {error && <ErrorNote message={error} />}
      {reports.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            emoji="✅"
            title="Queue is clear"
            body="No open post reports. Flagged posts will appear here."
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4">
          {reports.map((r) => (
            <Card key={r.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c8a4a]">
                    {r.post?.type ?? "post"} · reported{" "}
                    {formatDate(r.created_at)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-[15px] text-neutral-800">
                    {r.post?.body ?? "Post no longer available."}
                  </p>
                </div>
                <StatusPill status={r.status} />
              </div>
              <div className="mt-3 rounded-[1.25rem] bg-amber-50 px-4 py-3 text-sm">
                <p className="font-extrabold text-amber-900">
                  Reason: {r.reason}
                </p>
                <p className="mt-1 text-xs text-amber-800/70">
                  Reported by {r.reporter?.full_name ?? "a user"}
                  {r.post?.author?.full_name
                    ? ` · Post by ${r.post.author.full_name}`
                    : ""}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <SecondaryButton
                  className="!px-4 !py-2 !text-xs"
                  onClick={() => handleReport(r, "dismiss")}
                  disabled={busyId === r.id}
                >
                  {busyId === r.id ? "Working…" : "✔ Dismiss (keep post)"}
                </SecondaryButton>
                <DangerButton
                  className="!px-4 !py-2 !text-xs"
                  onClick={() => handleReport(r, "remove")}
                  disabled={busyId === r.id}
                >
                  {busyId === r.id ? "Working…" : "🗑 Remove post"}
                </DangerButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= COURSES & SERVICES ================= */

function ContentTab() {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [services, setServices] = useState<ServiceRowAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const body = await apiGet<{
        courses: CourseRow[];
        services: ServiceRowAdmin[];
      }>("/api/admin/content");
      setCourses(body.courses);
      setServices(body.services);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load content");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleCourse(c: CourseRow) {
    setBusyId(c.id);
    setError(null);
    try {
      await apiPatch(`/api/admin/courses/${c.id}`, {
        is_published: !c.is_published,
      });
      setCourses((prev) =>
        prev.map((x) =>
          x.id === c.id ? { ...x, is_published: !x.is_published } : x
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleService(s: ServiceRowAdmin) {
    setBusyId(s.id);
    setError(null);
    try {
      await apiPatch(`/api/admin/services/${s.id}`, {
        is_active: !s.is_active,
      });
      setServices((prev) =>
        prev.map((x) =>
          x.id === s.id ? { ...x, is_active: !x.is_active } : x
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading)
    return (
      <div className="mt-4 h-64 animate-pulse rounded-[2rem] bg-emerald-900/10" />
    );

  return (
    <div className="mt-4">
      {error && <ErrorNote message={error} />}

      <Eyebrow>Courses</Eyebrow>
      <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900">
        Academy courses
      </h3>
      {courses.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            emoji="📚"
            title="No courses"
            body="Academy courses will appear here."
          />
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {courses.map((c) => (
            <Card key={c.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold text-neutral-900">
                  {c.title}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {c.category} · {c.level} · {formatDate(c.created_at)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusPill status={c.is_published ? "published" : "unpublished"} />
                <SecondaryButton
                  className="!px-4 !py-2 !text-xs"
                  onClick={() => toggleCourse(c)}
                  disabled={busyId === c.id}
                >
                  {busyId === c.id
                    ? "…"
                    : c.is_published
                      ? "⏸ Unpublish"
                      : "▶ Publish"}
                </SecondaryButton>
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-8">
        <Eyebrow>Services</Eyebrow>
        <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900">
          Listed services
        </h3>
      </div>
      {services.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            emoji="🛠️"
            title="No services"
            body="Listed services will appear here."
          />
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {services.map((s) => (
            <Card key={s.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold text-neutral-900">
                  {s.title}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {s.category} · 👤 {s.provider?.full_name ?? "Provider"} ·{" "}
                  {formatDate(s.created_at)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusPill status={s.is_active ? "active" : "inactive"} />
                <SecondaryButton
                  className="!px-4 !py-2 !text-xs"
                  onClick={() => toggleService(s)}
                  disabled={busyId === s.id}
                >
                  {busyId === s.id
                    ? "…"
                    : s.is_active
                      ? "⏸ Deactivate"
                      : "▶ Activate"}
                </SecondaryButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= AUDIT LOG ================= */

function AuditTab() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const body = await apiGet<{ entries: AuditEntry[] }>(
          "/api/admin/audit"
        );
        setEntries(body.entries);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load audit log");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading)
    return (
      <div className="mt-4 h-64 animate-pulse rounded-[2rem] bg-emerald-900/10" />
    );
  if (error) return <ErrorNote message={error} />;

  return (
    <div className="mt-4">
      {entries.length === 0 ? (
        <EmptyState
          emoji="🧾"
          title="No audit entries"
          body="Admin actions will be recorded here."
        />
      ) : (
        <Card className="overflow-x-auto p-3 sm:p-4">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 text-[11px] font-bold uppercase tracking-[0.15em] text-neutral-400">
                <th className="px-3 py-3">Actor</th>
                <th className="px-3 py-3">Action</th>
                <th className="px-3 py-3">Entity</th>
                <th className="px-3 py-3">Time</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((a) => (
                <tr
                  key={a.id}
                  className="border-b border-neutral-50 align-top last:border-0"
                >
                  <td className="px-3 py-3 font-extrabold text-neutral-900">
                    {a.actor?.full_name ?? "System"}
                  </td>
                  <td className="px-3 py-3">
                    <code className="rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-900">
                      {a.action}
                    </code>
                  </td>
                  <td className="px-3 py-3 text-neutral-500">
                    {a.entity_type ?? "—"}
                    {a.entity_id && (
                      <span className="block font-mono text-[11px] text-neutral-400">
                        {a.entity_id.slice(0, 8)}…
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-neutral-500">
                    {formatDateTime(a.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

/* ================= DASHBOARD SHELL ================= */

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <AsPage wide>
      <Eyebrow>Admin</Eyebrow>
      <PageTitle>Admin Dashboard</PageTitle>
      <Subtitle>Platform overview, moderation and management.</Subtitle>

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {TABS.map((t) => (
          <Chip
            key={t.key}
            active={tab === t.key}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Chip>
        ))}
      </div>

      {tab === "overview" && <OverviewTab />}
      {tab === "users" && <UsersTab />}
      {tab === "marketplace" && <MarketplaceTab />}
      {tab === "community" && <CommunityTab />}
      {tab === "content" && <ContentTab />}
      {tab === "audit" && <AuditTab />}
    </AsPage>
  );
}
