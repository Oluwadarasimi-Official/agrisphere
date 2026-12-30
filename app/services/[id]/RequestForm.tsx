"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, PrimaryButton, FieldLabel, inputClass, EmptyState } from "@/lib/as-ui";

export default function RequestForm({ serviceId }: { serviceId: string }) {
  const [details, setDetails] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId,
          details: details.trim(),
          preferredDate: preferredDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div>
        <EmptyState
          emoji="✅"
          title="Request sent!"
          body="The provider has been notified. Track progress under My requests."
        />
        <div className="mt-4">
          <Link href="/services/requests">
            <PrimaryButton className="w-full">📨 View my requests</PrimaryButton>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Card>
      <h2 className="text-2xl font-extrabold tracking-tight text-neutral-900">
        📨 Request this service
      </h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div>
          <FieldLabel htmlFor="req-details">Details of what you need</FieldLabel>
          <textarea
            id="req-details"
            className={`${inputClass} min-h-[110px]`}
            placeholder="e.g. I need 3 hectares of cassava farmland ploughed at Ogbomoso. The land is fairly flat…"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            required
          />
        </div>
        <div>
          <FieldLabel htmlFor="req-date">Preferred date (optional)</FieldLabel>
          <input
            id="req-date"
            type="date"
            className={inputClass}
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
        </div>
        {error && (
          <p className="rounded-[1.5rem] bg-red-50 px-5 py-3.5 text-sm font-bold text-red-700">
            ⚠️ {error}
          </p>
        )}
        <PrimaryButton type="submit" className="w-full" disabled={loading}>
          {loading ? "Sending…" : "Send request"}
        </PrimaryButton>
      </form>
    </Card>
  );
}
