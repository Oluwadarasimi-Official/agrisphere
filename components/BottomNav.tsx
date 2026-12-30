"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/market", label: "Market", icon: "🧺" },
  { href: "/community", label: "Community", icon: "👥" },
  { href: "/messages", label: "Messages", icon: "💬" },
  { href: "/profile", label: "Profile", icon: "👤" },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div className="mx-auto grid max-w-3xl grid-cols-5 px-2 pt-2">
        {TABS.map((t) => {
          const active =
            t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] font-semibold transition ${
                active
                  ? "bg-emerald-700/10 text-emerald-800"
                  : "text-emerald-950/50 hover:text-emerald-800"
              }`}
            >
              <span className="text-xl leading-none" aria-hidden>
                {t.icon}
              </span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
