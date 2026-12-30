"use client";

import { useState } from "react";
import Link from "next/link";
import type { QuizQuestionPublic } from "./page";

interface ResultItem {
  position: number;
  question: string;
  options: string[];
  picked: number | null;
  correct_index: number;
  correct: boolean;
  explanation: string | null;
}

interface QuizResult {
  score_pct: number;
  correct: number;
  total: number;
  results: ResultItem[];
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function QuizRunner({
  quizId,
  courseSlug,
  questions,
}: {
  quizId: string;
  courseSlug: string;
  questions: QuizQuestionPublic[];
}) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() =>
    Array(questions.length).fill(-1)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);

  const q = questions[idx];
  const answered = answers.filter((a) => a >= 0).length;

  function pick(optionIdx: number) {
    if (result || submitting) return;
    const next = [...answers];
    next[idx] = optionIdx;
    setAnswers(next);
    if (idx < questions.length - 1) {
      setTimeout(() => setIdx(idx + 1), 300);
    }
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/academy/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId, answers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not grade quiz");
      setResult(data as QuizResult);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not grade quiz");
    } finally {
      setSubmitting(false);
    }
  }

  function retake() {
    setIdx(0);
    setAnswers(Array(questions.length).fill(-1));
    setResult(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    const passed = result.score_pct >= 60;
    return (
      <div>
        <div className="hero-card text-center">
          <p className="text-6xl">{passed ? "🎉" : "💪"}</p>
          <p className="mt-3 text-5xl font-extrabold tracking-tight">
            {result.score_pct}%
          </p>
          <p className="mt-2 font-semibold text-emerald-50/90">
            {result.correct} of {result.total} correct
          </p>
          <p className="mt-1 text-sm text-emerald-50/70">
            {passed
              ? "Excellent work — you've mastered this course!"
              : "Good effort — review the explanations and try again."}
          </p>
        </div>

        <h2 className="section-title mt-8">Review</h2>
        <div className="mt-3 space-y-3">
          {result.results.map((r, i) => (
            <div
              key={i}
              className={`rounded-[1.25rem] border bg-white p-5 shadow-sm ${
                r.correct ? "border-emerald-200" : "border-red-200"
              }`}
            >
              <p className="font-bold text-emerald-950">
                <span
                  className={`mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold text-white ${
                    r.correct ? "bg-emerald-600" : "bg-red-500"
                  }`}
                >
                  {r.correct ? "✓" : "✕"}
                </span>
                {r.question}
              </p>
              <div className="mt-3 space-y-1.5">
                {r.options.map((opt, oi) => {
                  const isCorrect = oi === r.correct_index;
                  const isPicked = oi === r.picked;
                  return (
                    <div
                      key={oi}
                      className={`rounded-xl px-3 py-2 text-sm font-medium ${
                        isCorrect
                          ? "bg-emerald-100 font-bold text-emerald-900"
                          : isPicked
                            ? "bg-red-100 text-red-900"
                            : "bg-emerald-950/[0.03] text-emerald-950/60"
                      }`}
                    >
                      {OPTION_LETTERS[oi]}. {opt}
                      {isCorrect && " ✓"}
                    </div>
                  );
                })}
              </div>
              {r.explanation && (
                <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm leading-relaxed text-emerald-900/80">
                  💡 {r.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={retake}
            className="flex-1 rounded-full border border-emerald-200 bg-white/70 px-6 py-3.5 font-bold text-emerald-900 backdrop-blur transition active:scale-[0.98]"
          >
            Retake quiz
          </button>
          <Link
            href={`/academy/${courseSlug}`}
            className="flex-1 rounded-full bg-emerald-700 px-6 py-3.5 text-center font-bold text-white shadow-lg shadow-emerald-900/25 transition active:scale-[0.98]"
          >
            Back to course
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between text-sm font-bold text-emerald-800">
        <span>
          Question {idx + 1} of {questions.length}
        </span>
        <span>{answered} answered</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-900/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 transition-all"
          style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
        />
      </div>
      <div className="mt-2 flex gap-1.5">
        {questions.map((_, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            aria-label={`Go to question ${i + 1}`}
            className={`h-2 flex-1 rounded-full transition ${
              i === idx
                ? "bg-emerald-700"
                : answers[i] >= 0
                  ? "bg-emerald-400"
                  : "bg-emerald-900/10"
            }`}
          />
        ))}
      </div>

      <div className="mt-4 rounded-[1.75rem] border border-emerald-900/5 bg-white p-6 shadow-sm">
        <p className="text-lg font-extrabold leading-snug text-emerald-950">
          {q.question}
        </p>
        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, oi) => {
            const selected = answers[idx] === oi;
            return (
              <button
                key={oi}
                onClick={() => pick(oi)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-left font-medium transition active:scale-[0.99] ${
                  selected
                    ? "border-emerald-700 bg-emerald-700 text-white shadow-md shadow-emerald-900/20"
                    : "border-emerald-100 bg-white/70 text-emerald-950 hover:border-emerald-300"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${
                    selected
                      ? "bg-white/25 text-white"
                      : "bg-emerald-50 text-emerald-800"
                  }`}
                >
                  {OPTION_LETTERS[oi]}
                </span>
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex gap-3">
        <button
          onClick={() => setIdx(Math.max(0, idx - 1))}
          disabled={idx === 0}
          className="rounded-full border border-emerald-200 bg-white/70 px-6 py-3 font-bold text-emerald-900 backdrop-blur transition active:scale-[0.98] disabled:opacity-40"
        >
          ← Back
        </button>
        {idx < questions.length - 1 ? (
          <button
            onClick={() => setIdx(idx + 1)}
            className="flex-1 rounded-full bg-emerald-700 px-6 py-3 font-bold text-white shadow-md shadow-emerald-900/20 transition active:scale-[0.98]"
          >
            Next →
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={submitting || answered < questions.length}
            className="flex-1 rounded-full bg-emerald-700 px-6 py-3 font-bold text-white shadow-lg shadow-emerald-900/25 transition active:scale-[0.98] disabled:opacity-50"
          >
            {submitting
              ? "Grading…"
              : answered < questions.length
                ? `Answer all (${answered}/${questions.length})`
                : "Submit answers"}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-3 text-center text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
