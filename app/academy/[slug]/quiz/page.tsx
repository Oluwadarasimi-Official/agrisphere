import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import QuizRunner from "./QuizRunner";

export interface QuizQuestionPublic {
  position: number;
  question: string;
  options: string[];
}

export default async function QuizPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: course } = await supabase
    .from("as_courses")
    .select("id, title, slug")
    .eq("slug", params.slug)
    .eq("is_published", true)
    .single();
  if (!course) notFound();

  const { data: enrollment } = await supabase
    .from("as_enrollments")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("course_id", course.id)
    .single();
  if (!enrollment) redirect(`/academy/${course.slug}`);

  const { data: quizzes } = await supabase
    .from("as_quizzes")
    .select("id, title")
    .eq("course_id", course.id)
    .limit(1);
  const quiz = quizzes?.[0];
  if (!quiz) notFound();

  const { data: questions } = await supabase
    .from("as_quiz_questions")
    .select("position, question, options")
    .eq("quiz_id", quiz.id)
    .order("position");

  // Strip correct_index/explanation server-side — grading happens via the API.
  const publicQuestions: QuizQuestionPublic[] = (questions ?? []).map((q) => ({
    position: q.position as number,
    question: q.question as string,
    options: (q.options ?? []) as string[],
  }));

  if (publicQuestions.length === 0) notFound();

  return (
    <div className="page">
      <Link
        href={`/academy/${course.slug}`}
        className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
      >
        ← {course.title}
      </Link>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
        Final quiz
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-emerald-950">
        {quiz.title}
      </h1>
      <p className="mt-2 text-sm font-medium text-emerald-950/60">
        {publicQuestions.length} questions · one at a time · graded instantly
      </p>

      <div className="mt-5">
        <QuizRunner
          quizId={quiz.id as string}
          courseSlug={course.slug as string}
          questions={publicQuestions}
        />
      </div>
    </div>
  );
}
