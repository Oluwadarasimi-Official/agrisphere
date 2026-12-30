"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useBizId } from "@/lib/useBizId";
import { formatNaira } from "@/lib/money";
import { ui, PageHeader, EmptyState } from "./_ui";

interface Business {
  id: string;
  name: string;
  location: string | null;
  role: string;
}

interface Alert {
  id: string;
  name: string;
  sku: string;
  unit: string;
  on_hand: number;
  reorder_level: number;
}

const NAV_LINKS = [
  { href: "inventory", emoji: "📦", title: "Inventory", body: "Items, stock levels, receive & adjust" },
  { href: "sales/new", emoji: "🧾", title: "Record Sale", body: "Point-of-sale checkout" },
  { href: "sales", emoji: "📃", title: "Sales", body: "Sales history & receipts" },
  { href: "purchases", emoji: "🚚", title: "Purchases", body: "Supplier purchases" },
  { href: "expenses", emoji: "💸", title: "Expenses", body: "Business expenses" },
  { href: "debts", emoji: "🤝", title: "Debts", body: "Customer & supplier debts" },
  { href: "returns", emoji: "↩️", title: "Returns", body: "Sales returns" },
  { href: "reports", emoji: "📊", title: "Reports", body: "Profit & loss, stock reports" },
];

function fmtQty(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function TraderInner() {
  const bizParam = useBizId();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [todayTotal, setTodayTotal] = useState<number | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [showNewBiz, setShowNewBiz] = useState(false);
  const [bizName, setBizName] = useState("");
  const [bizLoc, setBizLoc] = useState("");
  const [creating, setCreating] = useState(false);

  const biz = useMemo(() => {
    if (!businesses.length) return null;
    return businesses.find((b) => b.id === bizParam) ?? businesses[0];
  }, [businesses, bizParam]);

  const loadBusinesses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/trader/businesses");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not load businesses");
      setBusinesses(json.businesses ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load businesses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBusinesses();
  }, [loadBusinesses]);

  useEffect(() => {
    if (!biz) return;
    const today = new Date().toISOString().slice(0, 10);
    (async () => {
      try {
        const r = await fetch(
          `/api/trader/sales?biz=${biz.id}&from=${today}&to=${today}&limit=200`
        );
        const j = await r.json();
        if (r.ok) {
          const total = (j.sales ?? []).reduce(
            (s: number, x: { net_kobo: number }) => s + Number(x.net_kobo),
            0
          );
          setTodayTotal(total);
        }
      } catch {
        /* leave null */
      }
      try {
        const r = await fetch(`/api/trader/alerts?biz=${biz.id}`);
        const j = await r.json();
        if (r.ok) setAlerts(j.alerts ?? []);
      } catch {
        /* ignore */
      }
    })();
  }, [biz]);

  const createBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/trader/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: bizName.trim(), location: bizLoc.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not create business");
      setBizName("");
      setBizLoc("");
      setShowNewBiz(false);
      await loadBusinesses();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : "Could not create business");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className={ui.page}>
        <div className={`${ui.card} py-16 text-center`}>
          <p className="text-4xl">🌱</p>
          <p className={`${ui.muted} mt-3`}>Loading your businesses…</p>
        </div>
      </div>
    );
  }

  if (error && !businesses.length) {
    return (
      <div className={ui.page}>
        <div className={ui.error}>{error}</div>
      </div>
    );
  }

  if (!businesses.length) {
    return (
      <div className={ui.page}>
        <PageHeader
          eyebrow="Trader"
          title="My Businesses"
          subtitle="Set up your first business to start selling."
        />
        <div className={ui.card}>
          <form onSubmit={createBusiness} className="space-y-4">
            <div>
              <label className={ui.label}>Business name</label>
              <input
                className={ui.input}
                placeholder="e.g. Dara Agro Store"
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className={ui.label}>Location (optional)</label>
              <input
                className={ui.input}
                placeholder="e.g. Ilorin, Kwara State"
                value={bizLoc}
                onChange={(e) => setBizLoc(e.target.value)}
              />
            </div>
            <button type="submit" disabled={creating} className={ui.btnPrimary}>
              {creating ? "Creating…" : "Create business"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Trader"
        title={biz?.name ?? "My Businesses"}
        subtitle={biz?.location ?? "Point of sale & inventory"}
      />

      {businesses.length > 1 && (
        <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
          {businesses.map((b) => (
            <Link
              key={b.id}
              href={`/trader?biz=${b.id}`}
              className={`${ui.chip} ${b.id === biz?.id ? ui.chipActive : ""}`}
            >
              🏪 {b.name}
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className={ui.stat}>
          <p className={ui.statNumber}>
            {todayTotal == null ? "…" : formatNaira(todayTotal)}
          </p>
          <p className={ui.statLabel}>Sales today</p>
        </div>
        <div className={ui.stat}>
          <p className={ui.statNumber}>{alerts.length}</p>
          <p className={ui.statLabel}>Low-stock alerts</p>
        </div>
      </div>

      {alerts.length > 0 && biz && (
        <section className="mt-5">
          <h2 className={`${ui.sectionTitle} mb-2`}>⚠️ Low stock</h2>
          <div className={ui.card}>
            <ul className="divide-y divide-neutral-100">
              {alerts.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-bold text-neutral-900">{a.name}</p>
                    <p className={ui.muted}>
                      {a.sku} · {fmtQty(a.on_hand)} {a.unit} left
                    </p>
                  </div>
                  <Link
                    href={`/trader/inventory/receive?biz=${biz.id}`}
                    className={ui.btnIcon}
                  >
                    Restock
                  </Link>
                </li>
              ))}
            </ul>
            {alerts.length > 5 && (
              <p className={`${ui.muted} mt-2`}>+ {alerts.length - 5} more</p>
            )}
          </div>
        </section>
      )}

      <section className="mt-5">
        <h2 className={`${ui.sectionTitle} mb-2`}>Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={`/trader/${l.href}?biz=${biz?.id ?? ""}`}
              className={`${ui.card} block transition hover:shadow-lg active:scale-[0.98]`}
            >
              <p className="text-3xl">{l.emoji}</p>
              <p className="mt-2 font-extrabold text-neutral-900">{l.title}</p>
              <p className="mt-0.5 text-[13px] text-neutral-500">{l.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-5">
        {!showNewBiz ? (
          <button onClick={() => setShowNewBiz(true)} className={ui.btnSecondary}>
            ＋ New business
          </button>
        ) : (
          <div className={ui.card}>
            <h2 className={ui.sectionTitle}>New business</h2>
            <form onSubmit={createBusiness} className="mt-3 space-y-4">
              <div>
                <label className={ui.label}>Business name</label>
                <input
                  className={ui.input}
                  placeholder="e.g. Dara Agro Store"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className={ui.label}>Location (optional)</label>
                <input
                  className={ui.input}
                  placeholder="e.g. Ilorin, Kwara State"
                  value={bizLoc}
                  onChange={(e) => setBizLoc(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={creating} className={ui.btnPrimary}>
                  {creating ? "Creating…" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewBiz(false)}
                  className={ui.btnSecondary}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}

export default function TraderPage() {
  return (
    <Suspense
      fallback={
        <div className={ui.page}>
          <div className={`${ui.card} py-16 text-center`}>
            <p className="text-4xl">🌱</p>
            <p className={`${ui.muted} mt-3`}>Loading…</p>
          </div>
        </div>
      }
    >
      <TraderInner />
    </Suspense>
  );
}
