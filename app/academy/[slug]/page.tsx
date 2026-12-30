import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EnrollButton, LevelBadge, ProgressBar } from "../_components";

export default async function CourseDetail({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: course } = await supabase
    .from("as_courses")
    .select("id, title, slug, description, category, level, cover_emoji")
    .eq("slug", params.slug)
    .eq("is_published", true)
    .single();
  if (!course) notFound();

  const { data: lessons } = await supabase
    .from("as_lessons")
    .select("id, position, title, duration_min")
    .eq("course_id", course.id)
    .order("position");

  const { data: quizzes } = await supabase
    .from("as_quizzes")
    .select("id, title")
    .eq("course_id", course.id)
    .limit(1);
  const quiz = quizzes?.[0] ?? null;

  let enrollment: { progress_pct: number; completed: boolean } | null = null;
  let doneLessonIds = new Set<string>();
  let bestScore: number | null = null;

  if (user) {
    const { data: enr } = await supabase
      .from("as_enrollments")
      .select("progress_pct, completed")
      .eq("user_id", user.id)
      .eq("course_id", course.id)
      .single();
    if (enr) {
      enrollment = {
        progress_pct: enr.progress_pct as number,
        completed: enr.completed as boolean,
      };
      const lessonIds = (lessons ?? []).map((l) => l.id as string);
      if (lessonIds.length > 0) {
        const { data: prog } = await supabase
          .from("as_lesson_progress")
          .select("lesson_id")
          .eq("user_id", user.id)
          .in("lesson_id", lessonIds);
        doneLessonIds = new Set((prog ?? []).map((p) => p.lesson_id as string));
      }
    }
    if (quiz) {
      const { data: attempts } = await supabase
        .from("as_quiz_attempts")
        .select("score_pct")
        .eq("user_id", user.id)
        .eq("quiz_id", quiz.id)
        .order("score_pct", { ascending: false })
        .limit(1);
      if (attempts?.[0]) bestScore = attempts[0].score_pct as number;
    }
  }

  const lessonList = lessons ?? [];
  const firstUndone =
    lessonList.find((l) => !doneLessonIds.has(l.id as string)) ?? lessonList[0];

  return (
    <div className="page">
      <Link
        href="/academy"
        className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
      >
        ← All courses
      </Link>

      <div className="hero-card mt-3">
        <div className="flex items-start gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-white/20 text-4xl backdrop-blur">
            {course.cover_emoji}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-100/80">
              {course.category}
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
              {course.title}
            </h1>
          </div>
        </div>
        <p className="mt-4 leading-relaxed text-emerald-50/90">
          {course.description}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
            📚 {lessonList.length} lessons
          </span>
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold capitalize backdrop-blur">
            {course.level}
          </span>
          {quiz && (
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">
              📝 Final quiz
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 rounded-[1.75rem] border border-emerald-900/5 bg-white p-5 shadow-sm">
        {enrollment ? (
          <div>
            <div className="flex items-center justify-between">
              <p className="font-extrabold text-emerald-950">
                {enrollment.completed
                  ? "✅ Course completed — well done!"
                  : "Your progress"}
              </p>
              <span className="text-sm font-bold text-emerald-700">
                {enrollment.progress_pct}%
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar pct={enrollment.progress_pct} />
            </div>
            {firstUndone && !enrollment.completed && (
              <Link
                href={`/academy/${course.slug}/learn/${firstUndone.id}`}
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-emerald-700 px-6 py-3.5 font-bold text-white shadow-lg shadow-emerald-900/25 transition active:scale-[0.98]"
              >
                Continue learning →
              </Link>
            )}
          </div>
        ) : (
          <div>
            <p className="font-extrabold text-emerald-950">
              Start learning — it's free
            </p>
            <p className="mt-1 text-sm text-emerald-950/60">
              Enroll to track your progress through {lessonList.length} lessons
              and unlock the final quiz.
            </p>
            <div className="mt-4">
              {user ? (
                <EnrollButton courseId={course.id} />
              ) : (
                <Link
                  href="/login"
                  className="inline-flex w-full items-center justify-center rounded-full bg-emerald-700 px-6 py-3.5 font-bold text-white shadow-lg shadow-emerald-900/25 sm:w-auto"
                >
                  Sign in to enroll
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      <h2 className="section-title mt-8">Lessons</h2>
      <div className="mt-3 space-y-2.5">
        {lessonList.map((l, i) => {
          const done = doneLessonIds.has(l.id as string);
          const locked = !enrollment;
          const inner = (
            <div className="flex items-center gap-4 rounded-[1.25rem] border border-emerald-900/5 bg-white p-4 shadow-sm transition hover:shadow-md">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                  done
                    ? "bg-emerald-700 text-white"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-emerald-950">{l.title}</p>
                <p className="text-xs font-medium text-emerald-950/50">
                  Lesson {l.position} · ~{l.duration_min} min
                </p>
              </div>
              <span className="shrink-0 text-lg text-emerald-700">
                {locked ? "🔒" : "→"}
              </span>
            </div>
          );
          return locked ? (
            <div key={l.id as string} className="opacity-80">
              {inner}
            </div>
          ) : (
            <Link
              key={l.id as string}
              href={`/academy/${course.slug}/learn/${l.id}`}
            >
              {inner}
            </Link>
          );
        })}
      </div>

      {quiz && (
        <div className="mt-8">
          <h2 className="section-title">Final quiz</h2>
          <div className="mt-3 rounded-[1.75rem] border border-emerald-900/5 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-extrabold text-emerald-950">{quiz.title}</p>
                <p className="mt-1 text-sm text-emerald-950/60">
                  {bestScore !== null
                    ? `Best score so far: ${bestScore}%`
                    : "5 questions · test what you learned"}
                </p>
              </div>
              <span className="text-3xl">📝</span>
            </div>
            {enrollment ? (
              <Link
                href={`/academy/${course.slug}/quiz`}
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-emerald-700 px-6 py-3 font-bold text-white shadow-lg shadow-emerald-900/25 transition active:scale-[0.98]"
              >
                {bestScore !== null ? "Retake quiz" : "Take the quiz"} →
              </Link>
            ) : (
              <p className="mt-3 text-sm font-medium text-emerald-950/60">
                Enroll in this course to unlock the quiz.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 flex justify-center">
        <LevelBadge level={course.level} />
      </div>
    </div>
  );
}
