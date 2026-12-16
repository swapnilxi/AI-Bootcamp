"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Grade, PublicQuestion } from "../questions";
import { AnswerReview, QuestionField, QuizResults, submitAnswers } from "./quiz-shared";

function getNextQuestion(questions: PublicQuestion[], grades: Grade[], adaptive: boolean) {
  const seen = new Set(grades.map((grade) => grade.id));
  const remaining = questions.filter((question) => !seen.has(question.id));
  if (!adaptive || !grades.length) return remaining[0];

  // A weak domain gets another question until its unused questions run out.
  const accuracy = new Map<string, { hits: number; total: number }>();
  for (const grade of grades) {
    const score = accuracy.get(grade.domain) ?? { hits: 0, total: 0 };
    score.total++;
    if (grade.correct === grade.selected) score.hits++;
    accuracy.set(grade.domain, score);
  }
  const priority = (domain: string) => {
    const score = accuracy.get(domain);
    return score ? score.hits / score.total : 0.5;
  };
  return remaining.sort((a, b) => priority(a.domain) - priority(b.domain))[0];
}

export function PracticeDrill({ slug, questions, domainLabels, adaptive = false, workspace }: {
  slug: string;
  questions: PublicQuestion[];
  domainLabels: Record<string, string>;
  adaptive?: boolean;
  workspace?: boolean;
}) {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [selected, setSelected] = useState<number>();
  const [feedback, setFeedback] = useState<Grade>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const question = getNextQuestion(questions, grades, adaptive);
  if (!question) {
    return (
      <div className="space-y-4">
        <QuizResults slug={slug} grades={grades} domainLabels={domainLabels} workspace={workspace} />
        <Button type="button" variant="secondary" size="sm" onClick={() => setGrades([])}>Restart practice</Button>
      </div>
    );
  }

  async function checkAnswer(id: string) {
    if (selected === undefined || pending) return;
    setPending(true);
    setError("");
    try {
      const [result] = await submitAnswers(slug, [{ id, selected }]);
      if (!result) throw new Error();
      setFeedback(result);
    } catch {
      setError("Could not check your answer. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5 rounded-2xl border border-black-line bg-black-raised p-5 sm:p-7">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
        {grades.length + 1} / {questions.length} · {domainLabels[question.domain]}
      </p>
      <QuestionField question={question} legend={question.prompt} selected={selected} onSelect={setSelected} disabled={pending || !!feedback} />
      {error && <p role="alert" className="text-sm text-orange">{error}</p>}
      {feedback ? (
        <>
          <div role="status"><AnswerReview grade={feedback} /></div>
          <Button type="button" size="sm" onClick={() => {
            setGrades((previous) => [...previous, feedback]);
            setFeedback(undefined);
            setSelected(undefined);
          }}>
            {grades.length + 1 === questions.length ? "View results" : "Next question"}
          </Button>
        </>
      ) : (
        <Button type="button" size="sm" disabled={pending || selected === undefined} onClick={() => checkAnswer(question.id)}>
          {pending ? "Checking…" : "Check answer"}
        </Button>
      )}
    </div>
  );
}
