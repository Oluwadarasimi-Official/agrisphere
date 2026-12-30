import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, toErrorResponse } from "@/lib/auth";

interface GradedQuestion {
  position: number;
  question: string;
  options: string[];
  picked: number | null;
  correct_index: number;
  correct: boolean;
  explanation: string | null;
}

/**
 * POST /api/academy/quiz — { quizId, answers: number[] }
 * Grades server-side from correct_index, saves the attempt, and returns
 * the score plus per-question results with explanations.
 */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireApiUser();
    const body = await req.json().catch(() => ({}));
    const quizId = body?.quizId as string | undefined;
    const answers = body?.answers as unknown;
    if (!quizId || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: "quizId and answers are required" },
        { status: 400 }
      );
    }

    const { data: quiz } = await ctx.supabase
      .from("as_quizzes")
      .select("id, course:as_courses(is_published)")
      .eq("id", quizId)
      .single();
    const course = Array.isArray(quiz?.course) ? quiz.course[0] : quiz?.course;
    if (!quiz || !course || !course.is_published) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    const { data: questions, error: qError } = await ctx.supabase
      .from("as_quiz_questions")
      .select("position, question, options, correct_index, explanation")
      .eq("quiz_id", quizId)
      .order("position");
    if (qError) throw qError;
    const list = questions ?? [];
    if (list.length === 0) {
      return NextResponse.json({ error: "Quiz has no questions" }, { status: 400 });
    }
    if (answers.length !== list.length) {
      return NextResponse.json(
        { error: `Expected ${list.length} answers` },
        { status: 400 }
      );
    }

    const results: GradedQuestion[] = list.map((q, i) => {
      const options = (q.options ?? []) as string[];
      const picked =
        typeof answers[i] === "number" &&
        answers[i] >= 0 &&
        answers[i] < options.length
          ? (answers[i] as number)
          : null;
      const correct_index = q.correct_index as number;
      return {
        position: q.position as number,
        question: q.question as string,
        options,
        picked,
        correct_index,
        correct: picked === correct_index,
        explanation: (q.explanation as string | null) ?? null,
      };
    });

    const correctCount = results.filter((r) => r.correct).length;
    const score_pct = Math.round((correctCount / results.length) * 100);

    const { error: attemptError } = await ctx.supabase
      .from("as_quiz_attempts")
      .insert({
        user_id: ctx.userId,
        quiz_id: quizId,
        score_pct,
        answers: answers,
      });
    if (attemptError) throw attemptError;

    return NextResponse.json({
      ok: true,
      score_pct,
      correct: correctCount,
      total: results.length,
      results,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
