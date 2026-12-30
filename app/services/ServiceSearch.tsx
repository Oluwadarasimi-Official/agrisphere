"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { Chip } from "@/lib/as-ui";
import { SERVICE_CATEGORIES } from "@/lib/services-logistics";

export default function ServiceSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(searchParams.get("q") ?? "");
  const activeCat = searchParams.get("cat") ?? "";

  const catHref = (cat: string) => {
    const params = new URLSearchParams();
    if (value.trim()) params.set("q", value.trim());
    if (cat) params.set("cat", cat);
    const qs = params.toString();
    return `/services${qs ? `?${qs}` : ""}`;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (value.trim()) params.set("q", value.trim());
    if (activeCat) params.set("cat", activeCat);
    const qs = params.toString();
    router.push(`/services${qs ? `?${qs}` : ""}`);
  };

  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="relative">
        <input
          className="w-full rounded-full border border-neutral-200 bg-white py-4 pl-6 pr-16 text-[15px] text-neutral-900 shadow-[0_8px_25px_rgba(6,80,45,0.06)] outline-none placeholder:text-neutral-400 focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
          placeholder="Search services, categories, locations…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#0c9b4e] text-lg text-white shadow-md"
        >
          🔍
        </button>
      </form>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <Link href={catHref("")}>
          <Chip active={activeCat === ""}>All</Chip>
        </Link>
        {SERVICE_CATEGORIES.map((cat) => (
          <Link key={cat} href={catHref(cat)}>
            <Chip active={activeCat === cat}>{cat}</Chip>
          </Link>
        ))}
      </div>
    </div>
  );
}
