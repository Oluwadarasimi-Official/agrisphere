"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  AsPage,
  Eyebrow,
  PageTitle,
  Subtitle,
  Card,
  PrimaryButton,
  SecondaryButton,
  DangerButton,
  FieldLabel,
  inputClass,
  StatusPill,
  EmptyState,
} from "@/lib/as-ui";
import {
  DELIVERY_STEPS,
  formatDate,
  type DeliveryRow,
  type DeliveryStatus,
} from "@/lib/services-logistics";

interface DeliveriesPayload {
  myDeliveries: DeliveryRow[];
  myJobs: DeliveryRow[];
  available: DeliveryRow[];
}

type Action = "claim" | "start" | "deliver" | "cancel";

const STEP_ORDER: DeliveryStatus[] = [
  "pending",
  "assigned",
  "in_transit",
  "delivered",
];

const UNIT_OPTIONS = ["kg", "tonnes", "bags", "crates", "baskets", "pieces"];

/** Text-only progress timeline: reached steps highlighted, created_at is the
 *  only event timestamp shown (no tracking map, no invented timestamps). */
function StatusTimeline({ d }: { d: DeliveryRow }) {
  if (d.status === "cancelled") return null;
  const currentIdx = STEP_ORDER.indexOf(d.status);
  return (
    <ol className="mt-4 space-y-0">
      {DELIVERY_STEPS.map((step, i) => {
        const reached = i <= currentIdx;
        const isCurrent = i === currentIdx;
        return (
          <li key={step.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                  reached
                    ? "bg-[#0c8a4a] text-white shadow-md shadow-green-900/20"
                    : "border border-neutral-200 bg-white text-neutral-300"
                }`}
              >
                {reached ? "✓" : i + 1}
              </span>
              {i < DELIVERY_STEPS.length - 1 && (
                <span
                  className={`h-6 w-0.5 ${
                    i < currentIdx ? "bg-[#0c8a4a]" : "bg-neutral-200"
                  }`}
                />
              )}
            </div>
            <div className="pb-5">
              <p
                className={`text-sm font-extrabold ${
                  isCurrent
                    ? "text-[#0c8a4a]"
                    : reached
                      ? "text-neutral-800"
                      : "text-neutral-400"
                }`}
              >
                {step.label}
                {isCurrent && (
                  <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-900">
                    Current
                  </span>
                )}
              </p>
              {i === 0 && (
                <p className="text-xs text-neutral-400">
                  {formatDate(d.created_at)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function DeliveryCard({
  d,
  context,
  actions,
}: {
  d: DeliveryRow;
  context: "mine" | "available" | "job";
  actions?: ReactNode;
}) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0c8a4a]">
            {d.produce}
          </p>
          <h3 className="mt-1 text-xl font-extrabold tracking-tight text-neutral-900">
            {Number(d.quantity).toLocaleString()} {d.unit}
          </h3>
        </div>
        <StatusPill status={d.status} />
      </div>

      <p className="mt-2 text-sm font-semibold text-neutral-700">
        📍 {d.pickup} <span className="text-neutral-400">→</span> {d.destination}
      </p>
      <p className="mt-1 text-sm text-neutral-500">
        🗓️ Delivery date:{" "}
        <span className="font-semibold text-neutral-700">
          {d.delivery_date ? formatDate(d.delivery_date) : "Not set"}
        </span>
      </p>
      {context !== "mine" && (
        <p className="mt-1 text-xs text-neutral-400">
          👤 Requested by {d.requester?.full_name ?? "a farmer"}
        </p>
      )}
      {context !== "available" && d.transporter?.full_name && (
        <p className="mt-1 text-xs text-neutral-400">
          🚚 Transporter: {d.transporter.full_name}
        </p>
      )}

      <StatusTimeline d={d} />

      {actions && <div className="mt-auto flex flex-wrap gap-2 pt-3">{actions}</div>}
    </Card>
  );
}

function SectionHeader({
  eyebrow,
  title,
  count,
}: {
  eyebrow: string;
  title: string;
  count?: number;
}) {
  return (
    <div className="mt-10">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-neutral-900">
        {title}
        {count != null && (
          <span className="ml-2 align-middle text-base font-bold text-neutral-400">
            ({count})
          </span>
        )}
      </h2>
    </div>
  );
}

const EMPTY_FORM = {
  pickup: "",
  destination: "",
  produce: "",
  quantity: "",
  unit: "kg",
  delivery_date: "",
};

export default function LogisticsPage() {
  const [data, setData] = useState<DeliveriesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/deliveries");
      if (res.status === 401) {
        setAuthError(true);
        return;
      }
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Failed to load deliveries");
      setData(body as DeliveriesPayload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load deliveries");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function runAction(id: string, action: Action) {
    const labels: Record<Action, string> = {
      claim: "claim this job",
      start: "start transit",
      deliver: "mark as delivered",
      cancel: "cancel this delivery",
    };
    const destructive = action === "cancel";
    if (
      destructive &&
      !window.confirm(
        "Cancel this delivery? The transporter will be notified."
      )
    ) {
      return;
    }
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/deliveries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Could not ${labels[action]}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusyId(null);
    }
  }

  async function submitNew(e: React.FormEvent) {
    e.preventDefault();
    setFormBusy(true);
    setFormError(null);
    try {
      const res = await fetch("/api/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup: form.pickup,
          destination: form.destination,
          produce: form.produce,
          quantity: Number(form.quantity),
          unit: form.unit,
          delivery_date: form.delivery_date || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not create delivery");
      setForm(EMPTY_FORM);
      setFormOpen(false);
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setFormBusy(false);
    }
  }

  if (authError) {
    return (
      <AsPage>
        <Eyebrow>Logistics</Eyebrow>
        <PageTitle>AgriLogistics</PageTitle>
        <div className="mt-6">
          <EmptyState
            emoji="🔒"
            title="Sign in required"
            body="Sign in to request deliveries or claim transport jobs."
          />
        </div>
      </AsPage>
    );
  }

  const myDeliveries = data?.myDeliveries ?? [];
  const myJobs = data?.myJobs ?? [];
  const available = data?.available ?? [];

  return (
    <AsPage>
      <Eyebrow>Logistics</Eyebrow>
      <PageTitle>AgriLogistics</PageTitle>
      <Subtitle>
        Move your produce from farm to market. Request a delivery, or earn by
        transporting for others.
      </Subtitle>

      {error && (
        <div className="mt-4 rounded-[1.5rem] border border-red-200 bg-red-50 px-5 py-3.5 text-sm font-semibold text-red-800">
          ⚠️ {error}
        </div>
      )}

      {/* ============ MY DELIVERIES ============ */}
      <SectionHeader
        eyebrow="Requester"
        title="My deliveries"
        count={myDeliveries.length}
      />

      <div className="mt-4">
        {!formOpen ? (
          <button
            onClick={() => setFormOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#0c9b4e] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-green-900/20 transition active:scale-[0.98]"
          >
            ➕ Request a delivery
          </button>
        ) : (
          <Card>
            <h3 className="text-xl font-extrabold tracking-tight text-neutral-900">
              New delivery request
            </h3>
            <form onSubmit={submitNew} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="pickup">Pickup location *</FieldLabel>
                  <input
                    id="pickup"
                    className={inputClass}
                    placeholder="e.g. Oke-Odo Farm, Ilorin"
                    value={form.pickup}
                    onChange={(e) =>
                      setForm({ ...form, pickup: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="destination">Destination *</FieldLabel>
                  <input
                    id="destination"
                    className={inputClass}
                    placeholder="e.g. Bodija Market, Ibadan"
                    value={form.destination}
                    onChange={(e) =>
                      setForm({ ...form, destination: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="produce">Produce / item *</FieldLabel>
                  <input
                    id="produce"
                    className={inputClass}
                    placeholder="e.g. Fresh tomatoes"
                    value={form.produce}
                    onChange={(e) =>
                      setForm({ ...form, produce: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel htmlFor="quantity">Quantity *</FieldLabel>
                    <input
                      id="quantity"
                      type="number"
                      min="0"
                      step="any"
                      className={inputClass}
                      placeholder="500"
                      value={form.quantity}
                      onChange={(e) =>
                        setForm({ ...form, quantity: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="unit">Unit</FieldLabel>
                    <select
                      id="unit"
                      className={inputClass}
                      value={form.unit}
                      onChange={(e) =>
                        setForm({ ...form, unit: e.target.value })
                      }
                    >
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="delivery_date">
                    Preferred delivery date
                  </FieldLabel>
                  <input
                    id="delivery_date"
                    type="date"
                    className={inputClass}
                    value={form.delivery_date}
                    onChange={(e) =>
                      setForm({ ...form, delivery_date: e.target.value })
                    }
                  />
                </div>
              </div>

              {formError && (
                <p className="text-sm font-semibold text-red-700">
                  ⚠️ {formError}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <PrimaryButton type="submit" disabled={formBusy}>
                  {formBusy ? "Submitting…" : "🚚 Submit request"}
                </PrimaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setFormError(null);
                  }}
                >
                  Close
                </SecondaryButton>
              </div>
            </form>
          </Card>
        )}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-[2rem] bg-emerald-900/10" />
            ))}
          </div>
        ) : myDeliveries.length === 0 ? (
          <EmptyState
            emoji="📦"
            title="No deliveries yet"
            body="Request a delivery above and a transporter will claim it."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {myDeliveries.map((d) => (
              <DeliveryCard
                key={d.id}
                d={d}
                context="mine"
                actions={
                  d.status === "pending" ? (
                    <DangerButton
                      onClick={() => runAction(d.id, "cancel")}
                      disabled={busyId === d.id}
                    >
                      {busyId === d.id ? "Cancelling…" : "Cancel request"}
                    </DangerButton>
                  ) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* ============ TRANSPORT JOBS ============ */}
      <SectionHeader
        eyebrow="Earn as a transporter"
        title="Transport jobs"
        count={available.length}
      />
      <p className="mt-1 text-sm text-neutral-500">
        Open delivery requests near you. Claim a job to take it on.
      </p>
      <div className="mt-4">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-[2rem] bg-emerald-900/10" />
            ))}
          </div>
        ) : available.length === 0 ? (
          <EmptyState
            emoji="🛻"
            title="No open jobs right now"
            body="Check back later — new delivery requests appear here."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {available.map((d) => (
              <DeliveryCard
                key={d.id}
                d={d}
                context="available"
                actions={
                  <PrimaryButton
                    onClick={() => runAction(d.id, "claim")}
                    disabled={busyId === d.id}
                  >
                    {busyId === d.id ? "Claiming…" : "🤝 Claim this job"}
                  </PrimaryButton>
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* ============ MY TRANSPORT JOBS ============ */}
      <SectionHeader
        eyebrow="Deliveries I handle"
        title="My transport jobs"
        count={myJobs.length}
      />
      <div className="mt-4">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-[2rem] bg-emerald-900/10" />
            ))}
          </div>
        ) : myJobs.length === 0 ? (
          <EmptyState
            emoji="🚚"
            title="No jobs claimed yet"
            body="Claim a transport job above to start earning."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {myJobs.map((d) => (
              <DeliveryCard
                key={d.id}
                d={d}
                context="job"
                actions={
                  d.status === "assigned" ? (
                    <PrimaryButton
                      onClick={() => runAction(d.id, "start")}
                      disabled={busyId === d.id}
                    >
                      {busyId === d.id ? "Starting…" : "🛣️ Start transit"}
                    </PrimaryButton>
                  ) : d.status === "in_transit" ? (
                    <PrimaryButton
                      onClick={() => runAction(d.id, "deliver")}
                      disabled={busyId === d.id}
                    >
                      {busyId === d.id ? "Marking…" : "✅ Mark delivered"}
                    </PrimaryButton>
                  ) : undefined
                }
              />
            ))}
          </div>
        )}
      </div>
    </AsPage>
  );
}
