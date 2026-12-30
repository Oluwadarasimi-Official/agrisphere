import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import BottomNav from "@/components/BottomNav";
import AiChat from "@/components/AiChat";
import QuickAccessSidebar from "@/components/QuickAccessSidebar";

export const metadata: Metadata = {
  title: "AgriSphere — Connect. Grow. Trade.",
  description:
    "The all-in-one agriculture platform: marketplace, community, farm management, learning and logistics.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-40 border-b border-white/40 bg-white/70 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2.5">
              <QuickAccessSidebar />
              <Link href="/" className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-xl text-white shadow-md shadow-emerald-900/20">
                  🌱
                </span>
                <span>
                  <span className="block text-lg font-extrabold tracking-tight text-emerald-950">
                    AgriSphere
                  </span>
                  <span className="block text-[11px] font-medium text-emerald-800/60">
                    Connect. Grow. Trade.
                  </span>
                </span>
              </Link>
            </div>
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-100 bg-white/70 text-xl backdrop-blur"
            >
              🔔
            </Link>
          </div>
        </header>
        <main className="min-h-[80dvh]">{children}</main>
        {/* Floating Agri Intelligence chat (compact, bottom-nav accessible) */}
        <AiChat />
        <BottomNav />
      </body>
    </html>
  );
}
