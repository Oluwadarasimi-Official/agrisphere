import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatNairaShort } from "@/lib/money";
import { timeAgo } from "@/app/community/time";
import { withTimeout } from "@/lib/fetch-timeout";

interface ProductCard {
  id: string;
  title: string;
  price_kobo: number;
  unit: string;
  image_url: string | null;
  location: string | null;
  category: { name: string } | null;
}

interface PostCard {
  id: string;
  body: string;
  type: string;
  created_at: string;
  author: { full_name: string } | null;
}

interface CourseCard {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: string;
  cover_emoji: string;
}

const TYPE_EMOJI: Record<string, string> = {
  post: "💬",
  tip: "💡",
  question: "❓",
  showcase: "🌟",
  announcement: "📢",
};

export const dynamic = "force-dynamic";

/**
 * Home dashboard — replicates the AgriSphere home design exactly:
 * white header (from layout), big emerald hero card, 2×2 stat cards,
 * search, quick-access grid, marketplace highlights, community and
 * academy previews — all powered by real Supabase data.
 */
export default async function Home({
  searchParams,
}: {
  searchParams?: { password?: string };
}) {
  const supabase = createClient();
  // All home data in parallel with a hard cap: a slow/paused backend must
  // never hang the landing page — sections simply render empty instead.
  const empty = { data: null } as const;
  const [userRes, productsRes, postsRes, coursesRes] = await Promise.all([
    withTimeout(supabase.auth.getUser(), 10000, {
      data: { user: null },
      error: null,
    } as never),
    withTimeout(
      supabase
        .from("as_products")
        .select(
          "id, title, price_kobo, unit, image_url, location, category:as_categories!as_products_category_id_fkey(name)"
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(8),
      4000,
      empty as never
    ),
    withTimeout(
      supabase
        .from("as_posts")
        .select(
          "id, body, type, created_at, author:as_profiles!as_posts_author_id_fkey(full_name)"
        )
        .order("created_at", { ascending: false })
        .limit(3),
      4000,
      empty as never
    ),
    withTimeout(
      supabase
        .from("as_courses")
        .select("id, slug, title, category, level, cover_emoji")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .limit(3),
      4000,
      empty as never
    ),
  ]);
  const user = (userRes as { data: { user: unknown } }).data.user;
  const products = (productsRes as { data: unknown[] | null }).data;
  const posts = (postsRes as { data: unknown[] | null }).data;
  const courses = (coursesRes as { data: unknown[] | null }).data;

  const getStartedHref = user ? "/profile" : "/signup";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-32 pt-4 sm:max-w-5xl">
      {searchParams?.password === "updated" && (
        <p className="mb-4 rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
          ✅ Your password has been updated.
        </p>
      )}

      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#046c36] via-[#0b8a45] to-[#12a154] p-5 text-white shadow-xl shadow-emerald-900/30 sm:p-7">
        {/* decorative blobs */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-emerald-950/20"
        />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/80">
            The all-in-one agriculture platform
          </p>
          <h1 className="mt-2 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Connect. Grow.
            <br />
            Trade.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/85">
            AgriSphere unites a marketplace, social network, farm management,
            knowledge and logistics — built to work with zero external
            services.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={getStartedHref}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-extrabold text-[#0b7a43] shadow-lg transition active:scale-[0.98]"
            >
              Get Started <span aria-hidden>→</span>
            </Link>
            <Link
              href="/market"
              className="inline-flex items-center gap-2 rounded-full bg-white/85 px-6 py-3 text-[15px] font-extrabold text-neutral-900 shadow-lg transition active:scale-[0.98]"
            >
              Explore Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* ============ STATS (labels only) ============ */}
      <section
        aria-label="Platform sections"
        className="mt-5 grid grid-cols-2 gap-4"
      >
        {[
          { label: "Active Members", icon: "👥", href: "/community" },
          { label: "Listings", icon: "🧺", href: "/market" },
          { label: "Academy Courses", icon: "🎓", href: "/academy" },
          { label: "Community Posts", icon: "💬", href: "/community" },
        ].map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-[2rem] bg-white p-6 text-center shadow-[0_10px_35px_rgba(6,80,45,0.07)] transition active:scale-[0.97] sm:p-8"
          >
            <p className="text-4xl" aria-hidden>
              {s.icon}
            </p>
            <p className="mt-2 text-[15px] font-extrabold tracking-tight text-[#0b7a43]">
              {s.label}
            </p>
          </Link>
        ))}
      </section>

      {/* ============ SEARCH ============ */}
      <section className="mt-6">
        <form
          action="/market"
          method="get"
          className="flex items-center gap-2 rounded-full bg-white px-5 py-1 shadow-[0_10px_35px_rgba(6,80,45,0.07)]"
        >
          <span aria-hidden className="text-xl text-neutral-400">
            🔍
          </span>
          <input
            name="q"
            type="search"
            placeholder="Search the marketplace…"
            aria-label="Search the marketplace"
            className="w-full bg-transparent py-3.5 text-[15px] text-neutral-900 outline-none placeholder:text-neutral-400"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-[#0c9b4e] px-5 py-2.5 text-sm font-bold text-white transition active:scale-[0.97]"
          >
            Search
          </button>
        </form>
      </section>

      {/* ============ MARKETPLACE HIGHLIGHTS ============ */}
      {products && products.length > 0 && (
        <section className="mt-10">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#0c8a4a]">
                Fresh listings
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                Marketplace highlights
              </h2>
            </div>
            <Link
              href="/market"
              className="shrink-0 text-sm font-bold text-[#0b7a43] underline-offset-2 hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="no-scrollbar -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1">
            {(products as unknown as ProductCard[]).map((p) => (
              <Link
                key={p.id}
                href={`/market/${p.id}`}
                className="w-44 shrink-0 snap-start overflow-hidden rounded-[1.75rem] bg-white shadow-[0_10px_35px_rgba(6,80,45,0.07)] transition active:scale-[0.97]"
              >
                <div className="flex h-28 items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image_url}
                      alt={p.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="text-4xl" aria-hidden>
                      🌾
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <p className="line-clamp-2 text-sm font-bold leading-snug text-neutral-900">
                    {p.title}
                  </p>
                  <p className="mt-1.5 text-[15px] font-extrabold text-[#0b7a43]">
                    {formatNairaShort(p.price_kobo)}
                    <span className="font-bold"> / {p.unit}</span>
                  </p>
                  {p.location && (
                    <p className="mt-0.5 truncate text-xs text-neutral-400">
                      📍 {p.location}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ============ COMMUNITY PREVIEW ============ */}
      {posts && posts.length > 0 && (
        <section className="mt-10">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#0c8a4a]">
                From the community
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                Latest updates
              </h2>
            </div>
            <Link
              href="/community"
              className="shrink-0 text-sm font-bold text-[#0b7a43] underline-offset-2 hover:underline"
            >
              Join in →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(posts as unknown as PostCard[]).map((p) => (
              <Link
                key={p.id}
                href={`/community/${p.id}`}
                className="block rounded-[1.75rem] bg-white p-5 shadow-[0_10px_35px_rgba(6,80,45,0.07)] transition active:scale-[0.99]"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-green-50 text-lg"
                    aria-hidden
                  >
                    {TYPE_EMOJI[p.type] ?? "💬"}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-neutral-900">
                      {p.author?.full_name ?? "AgriSphere member"}
                    </p>
                    <p className="text-xs text-neutral-400">
                      {timeAgo(p.created_at)}
                    </p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-neutral-600">
                  {p.body}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ============ ACADEMY PREVIEW ============ */}
      {courses && courses.length > 0 && (
        <section className="mt-10">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#0c8a4a]">
                Learn & grow
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                Agri Academy
              </h2>
            </div>
            <Link
              href="/academy"
              className="shrink-0 text-sm font-bold text-[#0b7a43] underline-offset-2 hover:underline"
            >
              All courses →
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(courses as unknown as CourseCard[]).map((c) => (
              <Link
                key={c.id}
                href={`/academy/${c.slug}`}
                className="rounded-[1.75rem] bg-white p-5 shadow-[0_10px_35px_rgba(6,80,45,0.07)] transition active:scale-[0.98]"
              >
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-2xl"
                  aria-hidden
                >
                  {c.cover_emoji}
                </span>
                <p className="mt-3 line-clamp-2 text-[15px] font-extrabold leading-snug text-neutral-900">
                  {c.title}
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-widest text-[#0b7a43]">
                  {c.category} · {c.level}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
