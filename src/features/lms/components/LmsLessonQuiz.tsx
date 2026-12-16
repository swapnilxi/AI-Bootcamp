"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, HelpCircle, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { LMS_ROUTES } from "../routes";
import type { LmsQuizAttemptSummary, LmsQuizQuestion } from "../types";

type PlayableQuestion = Pick<LmsQuizQuestion, "question" | "options"> & Partial<Pick<LmsQuizQuestion, "answerIndex" | "explanation">> & { id?: string };

export function LmsLessonQuiz({
  lessonId,
  signedIn,
  onPassed,
}: {
  lessonId: string;
  signedIn: boolean;
  onPassed?: () => void;
}) {
  const [attempts, setAttempts] = useState<LmsQuizAttemptSummary[]>([]);
  const [authoredQuestions, setAuthoredQuestions] = useState<PlayableQuestion[] | null>(null);
  const [questions, setQuestions] = useState<PlayableQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState<LmsQuizAttemptSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch(LMS_ROUTES.quiz(lessonId));
      if (res.ok) {
        const data = await res.json();
        setAttempts(data.attempts || []);
        if (Array.isArray(data.authoredQuestions) && data.authoredQuestions.length > 0) {
          setAuthoredQuestions(data.authoredQuestions);
          setQuestions(data.authoredQuestions);
        }
      }
    } catch {
      /* silent */
    }
  }, [lessonId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  async function startQuiz() {
    setError(null);
    setAnswers({});
    setSubmitted(null);
    if (authoredQuestions && authoredQuestions.length > 0) {
      setQuestions(authoredQuestions);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(LMS_ROUTES.quiz(lessonId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not prepare quiz");
      }
      if (data.source === "authored") setAuthoredQuestions(data.questions);
      setQuestions(data.questions || []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function submitQuiz() {
    if (!questions) return;
    setSubmitting(true);
    setError(null);
    try {
      const answerArray = questions.map((_, idx) => answers[idx] ?? -1);
      const res = await fetch(LMS_ROUTES.quiz(lessonId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(authoredQuestions ? { questionIds: questions.map((question) => question.id), answers: answerArray } : { questions, answers: answerArray }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to grade quiz");
      }
      if (Array.isArray(data.review)) setQuestions(data.review);
      setSubmitted(data.attempt);
      setAttempts((prev) => [data.attempt, ...prev]);
      if (data.attempt?.passed) {
        onPassed?.();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const allAnswered = !!questions && questions.every((_, i) => answers[i] !== undefined);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-cream">Lesson Mastery Quiz</h3>
          <p className="text-xs text-text-muted">Score 60% or higher to earn +30 XP and record a passing attempt.</p>
        </div>
        {attempts.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <Award className="h-3.5 w-3.5" />
            Best: {Math.max(...attempts.map((a) => Math.round((a.score / Math.max(1, a.total)) * 100)))}%
          </span>
        )}
      </div>

      {!signedIn ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 text-center text-sm text-text-muted">
          Sign in to take quizzes and track your mastery history.
        </div>
      ) : !questions ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-8 text-center space-y-4">
          <HelpCircle className="mx-auto h-7 w-7 text-orange" />
          <p className="mx-auto max-w-md text-sm text-text-muted">
            Test your understanding of this lesson with an instant knowledge check.
          </p>
          <button
            type="button"
            onClick={startQuiz}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Preparing Quiz..." : "Start Knowledge Check"}
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      ) : (
        <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#141210] p-5 sm:p-6">
          {submitted && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                submitted.passed
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-orange/35 bg-orange/10 text-cream"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {submitted.passed ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                ) : (
                  <HelpCircle className="h-5 w-5 text-orange" />
                )}
                <div>
                  <p className="text-sm font-semibold">
                    Score: {submitted.score} / {submitted.total} ({Math.round((submitted.score / submitted.total) * 100)}%)
                  </p>
                  <p className="text-xs opacity-80">
                    {submitted.passed ? "Passed! +30 XP awarded." : "Review the explanations below and try again."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={startQuiz}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-cream/25 px-4 py-1.5 text-xs font-semibold text-cream hover:bg-cream/10 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake
              </button>
            </div>
          )}

          <div className="space-y-6">
            {questions.map((q, qi) => {
              const picked = answers[qi];
              return (
                <div key={qi} className="space-y-2.5">
                  <p className="text-sm font-medium text-cream">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="grid gap-2">
                    {q.options.map((opt, oi) => {
                      const isCorrect = oi === q.answerIndex;
                      const isPicked = picked === oi;
                      const style = submitted
                        ? isCorrect
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                          : isPicked
                          ? "border-red-500/40 bg-red-500/10 text-red-200"
                          : "border-white/[0.06] text-text-muted"
                        : isPicked
                        ? "border-orange bg-orange/15 text-cream"
                        : "border-white/[0.1] text-text hover:border-cream/30";

                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={!!submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qi]: oi }))}
                          className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${style}`}
                        >
                          {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />}
                          {submitted && !isCorrect && isPicked && <XCircle className="h-4 w-4 shrink-0 text-red-300" />}
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="rounded-xl bg-white/[0.03] px-3.5 py-2 text-xs leading-relaxed text-text-muted">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!submitted && (
            <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
              <span className="text-xs text-text-muted">
                {Object.keys(answers).length} of {questions.length} answered
              </span>
              <button
                type="button"
                disabled={!allAnswered || submitting}
                onClick={submitQuiz}
                className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-40 cursor-pointer"
              >
                {submitting ? "Grading..." : "Submit Answers"}
              </button>
            </div>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      )}

      {attempts.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">Recent Attempts</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {attempts.slice(0, 4).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#141210] px-4 py-2.5 text-xs"
              >
                <span className="text-cream font-medium tabular-nums">
                  {a.score}/{a.total} ({Math.round((a.score / Math.max(1, a.total)) * 100)}%)
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    a.passed ? "bg-emerald-500/15 text-emerald-300" : "bg-orange/15 text-orange"
                  }`}
                >
                  {a.passed ? "Passed" : "Review"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
