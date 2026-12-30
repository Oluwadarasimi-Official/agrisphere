import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MarkCompleteButton, ProgressBar } from "../../../_components";

export default async function LessonPage({
  params,
}: {
  params: { slug: string; lessonId: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: course } = await supabase
    .from("as_courses")
    .select("id, title, slug")
    .eq("slug", params.slug)
    .eq("is_published", true)
    .single();
  if (!course) notFound();

  const { data: lesson } = await supabase
    .from("as_lessons")
    .select("id, position, title, body_md, duration_min")
    .eq("id", params.lessonId)
    .eq("course_id", course.id)
    .single();
  if (!lesson) notFound();

  const { data: allLessons } = await supabase
    .from("as_lessons")
    .select("id, position, title")
    .eq("course_id", course.id)
    .order("position");
  const list = allLessons ?? [];
  const idx = list.findIndex((l) => (l.id as string) === lesson.id);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;

  let enrolled = false;
  let isDone = false;
  let progressPct = 0;

  if (user) {
    const { data: enr } = await supabase
      .from("as_enrollments")
      .select("progress_pct")
      .eq("user_id", user.id)
      .eq("course_id", course.id)
      .single();
    enrolled = !!enr;
    progressPct = (enr?.progress_pct as number) ?? 0;
    if (enrolled) {
      const { data: prog } = await supabase
        .from("as_lesson_progress")
        .select("lesson_id")
        .eq("user_id", user.id)
        .eq("lesson_id", lesson.id)
        .single();
      isDone = !!prog;
    }
  }

  const paragraphs = (lesson.body_md as string).split(/\n\s*\n/);

  return (
    <div className="page">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/academy/${course.slug}`}
          className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
        >
          ← {course.title}
        </Link>
        <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          Lesson {lesson.position} of {list.length}
        </span>
      </div>

      <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
        Lesson {lesson.position}
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-4xl">
        {lesson.title}
      </h1>
      <p className="mt-2 text-sm font-medium text-emerald-950/50">
        ⏱ ~{lesson.duration_min} min read
      </p>

      {enrolled && (
        <div className="mt-4">
          <ProgressBar pct={progressPct} />
        </div>
      )}

      <article className="mt-6 rounded-[1.75rem] border border-emerald-900/5 bg-white p-6 shadow-sm sm:p-8">
        {paragraphs.map((p, i) => (
          <p
            key={i}
            className="mb-5 text-[16px] leading-[1.8] text-emerald-950/85 last:mb-0"
          >
            {p.trim()}
          </p>
        ))}
      </article>

      <div className="mt-6">
        {enrolled ? (
          isDone ? (
            <div className="rounded-[1.25rem] border border-emerald-200 bg-emerald-50 p-4 text-center">
              <p className="font-extrabold text-emerald-800">
                ✓ Lesson completed
              </p>
            </div>
          ) : (
            <MarkCompleteButton lessonId={lesson.id as string} />
          )
        ) : (
          <div className="rounded-[1.25rem] border border-emerald-900/10 bg-white p-4 text-center shadow-sm">
            <p className="text-sm font-medium text-emerald-950/70">
              <Link
                href="/login"
                className="font-bold text-emerald-700 underline"
              >
                Sign in
              </Link>{" "}
              and enroll to track your progress.
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        {prev ? (
          <Link
            href={`/academy/${course.slug}/learn/${prev.id}`}
            className="flex-1 rounded-full border border-emerald-200 bg-white/70 px-5 py-3 text-center text-sm font-bold text-emerald-900 backdrop-blur transition active:scale-[0.98]"
          >
            ← Prev
          </Link>
        ) : (
          <span className="flex-1" />
        )}
        {next ? (
          <Link
            href={`/academy/${course.slug}/learn/${next.id}`}
            className="flex-1 rounded-full bg-emerald-700 px-5 py-3 text-center text-sm font-bold text-white shadow-md shadow-emerald-900/20 transition active:scale-[0.98]"
          >
            Next →
          </Link>
        ) : (
          <Link
            href={`/academy/${course.slug}/quiz`}
            className="flex-1 rounded-full bg-emerald-700 px-5 py-3 text-center text-sm font-bold text-white shadow-md shadow-emerald-900/20 transition active:scale-[0.98]"
          >
            Take the quiz →
          </Link>
        )}
      </div>
    </div>
  );
}
