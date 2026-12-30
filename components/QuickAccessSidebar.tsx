"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

const QUICK_LINKS = [
  { href: "/market", label: "Marketplace", icon: "🧺" },
  { href: "/community", label: "Community", icon: "👥" },
  { href: "/messages", label: "Messages", icon: "💬" },
  { href: "/academy", label: "Academy", icon: "🎓" },
  { href: "/farm", label: "My Farm", icon: "🌾" },
  { href: "/services", label: "Services", icon: "🛠️" },
  { href: "/logistics", label: "Logistics", icon: "🚚" },
  { href: "/trader", label: "Trader", icon: "📊" },
];

/**
 * Quick-access sidebar drawer — hidden completely until the hamburger
 * icon is tapped. Slides in from the left over the content.
 *
 * NOTE: the overlay + drawer render via a portal to document.body because
 * the sticky header uses backdrop-blur, which creates a CSS containing
 * block that breaks `position: fixed` for descendants.
 */
export default function QuickAccessSidebar() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll when open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open ]);

  const drawer =
    mounted && open
      ? createPortal(
          <>
            {/* dimmed overlay */}
            <div
              aria-hidden
              onClick={() => setOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 90,
                background: "rgba(4,40,24,0.45)",
                backdropFilter: "blur(2px)",
              }}
            />
            {/* drawer panel */}
            <aside
              aria-label="Quick access"
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                zIndex: 91,
                height: "100dvh",
                width: "288px",
                maxWidth: "85vw",
                background: "#ffffff",
                boxShadow: "0 25px 60px rgba(0,0,0,0.25)",
                display: "flex",
                flexDirection: "column",
                transform: open ? "translateX(0)" : "translateX(-100%)",
                transition: "transform 0.3s ease-out",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "1px solid #ecfdf5",
                  padding: "16px 20px",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <span
                    style={{
                      display: "flex",
                      height: "36px",
                      width: "36px",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "12px",
                      background:
                        "linear-gradient(135deg,#10b981,#047857)",
                      fontSize: "18px",
                      color: "#fff",
                    }}
                  >
                    🌱
                  </span>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: 800,
                      letterSpacing: "-0.01em",
                      color: "#022c22",
                    }}
                  >
                    Quick access
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close quick access menu"
                  style={{
                    display: "flex",
                    height: "36px",
                    width: "36px",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "12px",
                    background: "#f5f5f4",
                    fontSize: "18px",
                    color: "#57534e",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              </div>
              <nav
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "12px",
                }}
              >
                {QUICK_LINKS.map((q) => (
                  <Link
                    key={q.href}
                    href={q.href}
                    onClick={() => setOpen(false)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "14px",
                      borderRadius: "16px",
                      padding: "14px 16px",
                      textDecoration: "none",
                    }}
                  >
                    <span style={{ fontSize: "24px" }} aria-hidden>
                      {q.icon}
                    </span>
                    <span
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "#292524",
                      }}
                    >
                      {q.label}
                    </span>
                  </Link>
                ))}
              </nav>
              <p
                style={{
                  borderTop: "1px solid #ecfdf5",
                  padding: "16px 20px",
                  textAlign: "center",
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.25em",
                  color: "rgba(6,120,70,0.5)",
                  margin: 0,
                }}
              >
                CONNECT. GROW. TRADE.
              </p>
            </aside>
          </>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open quick access menu"
        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-white/70 text-xl text-emerald-950 backdrop-blur transition active:scale-95"
      >
        ☰
      </button>
      {drawer}
    </>
  );
}
