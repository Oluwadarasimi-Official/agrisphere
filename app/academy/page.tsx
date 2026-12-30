import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LevelBadge, ProgressBar } from "./_components";
import { DEMO_BADGE_CLASS } from "@/lib/demo";

interface CatalogCourse {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  level: string;
  cover_emoji: string;
  as_lessons: { count: number }[];
}

function hrefWith(
  base: string,
  params: { q?: string; category?: string }
): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.category) sp.set("category", params.category);
  const s = sp.toString();
  return s ? `${base}?${s}` : base;
}

export default async function AcademyCatalog({
  searchParams,
}: {
  searchParams: { q?: string; category?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("as_courses")
    .select(
      "id, title, slug, description, category, level, cover_emoji, as_lessons(count)"
    )
    .eq("is_published", true)
    .order("title");
  const allCourses = (data ?? []) as CatalogCourse[];

  let enrollMap = new Map<string, { progress_pct: number; completed: boolean }>();
  if (user) {
    const { data: enrollments } = await supabase
      .from("as_enrollments")
      .select("course_id, progress_pct, completed")
      .eq("user_id", user.id);
    enrollMap = new Map(
      (enrollments ?? []).map((e) => [
        e.course_id as string,
        {
          progress_pct: e.progress_pct as number,
          completed: e.completed as boolean,
        },
      ])
    );
  }

  const q = (searchParams.q ?? "").trim().toLowerCase();
  const activeCategory = searchParams.category ?? "";
  const categories = Array.from(new Set(allCourses.map((c) => c.category))).sort();

  const courses = allCourses.filter((c) => {
    if (activeCategory && c.category !== activeCategory) return false;
    if (
      q &&
      !`${c.title} ${c.description} ${c.category}`.toLowerCase().includes(q)
    )
      return false;
    return true;
  });

  return (
    <div className="page-wide">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
        Learn
      </p>
      <h1 className="mt-1 text-4xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl">
        Agri Academy
      </h1>
      <p className="mt-2 text-emerald-950/60">
        {allCourses.length} free courses · practical farming knowledge, made for
        Nigeria
      </p>

      <form method="GET" action="/academy" className="mt-5 flex gap-2">
        {activeCategory && (
          <input type="hidden" name="category" value={activeCategory} />
        )}
        <input
          name="q"
          defaultValue={searchParams.q ?? ""}
          placeholder="Search courses…"
          className="input !rounded-full"
        />
        <button
          type="submit"
          className="shrink-0 rounded-full bg-emerald-700 px-6 font-bold text-white shadow-md shadow-emerald-900/20 transition active:scale-[0.98]"
        >
          Search
        </button>
      </form>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        <Link
          href={hrefWith("/academy", { q: searchParams.q })}
          className={`chip ${!activeCategory ? "chip-active" : ""}`}
        >
          All
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat}
            href={hrefWith("/academy", {
              q: searchParams.q,
              category: cat,
            })}
            className={`chip ${activeCategory === cat ? "chip-active" : ""}`}
          >
            {cat}
          </Link>
        ))}
      </div>

      {courses.length === 0 ? (
        <div className="mt-8 rounded-[1.75rem] bg-white p-8 text-center shadow-sm">
          <p className="text-4xl">🔍</p>
          <p className="mt-3 font-bold text-emerald-950">No courses found</p>
          <p className="mt-1 text-sm text-emerald-950/60">
            Try a different search or category.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const lessonCount = c.as_lessons?.[0]?.count ?? 0;
            const enr = enrollMap.get(c.id);
            return (
              <Link
                key={c.id}
                href={`/academy/${c.slug}`}
                className="flex flex-col rounded-[1.75rem] border border-emerald-900/5 bg-white p-5 shadow-sm transition hover:shadow-md active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-3xl shadow-md shadow-emerald-900/20">
                    {c.cover_emoji}
                  </span>
                  <div className="flex flex-col items-end gap-1.5">
                    <LevelBadge level={c.level} />
                    <span className={DEMO_BADGE_CLASS}>Demo</span>
                  </div>
                </div>
                <h2 className="mt-4 text-lg font-extrabold tracking-tight text-emerald-950">
                  {c.title}
                </h2>
                <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-emerald-950/60">
                  {c.description}
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-800/70">
                  <span className="rounded-full bg-emerald-50 px-3 py-1">
                    📚 {lessonCount} lessons
                  </span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1">
                    {c.category}
                  </span>
                </div>
                {enr && (
                  <div className="mt-3">
                    <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                      <span className="text-emerald-800">
                        {enr.completed
                          ? "✅ Completed"
                          : `${enr.progress_pct}% complete`}
                      </span>
                    </div>
                    <ProgressBar pct={enr.progress_pct} />
                  </div>
                )}
                <span className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white">
                  {enr ? "Continue learning →" : "View course →"}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
