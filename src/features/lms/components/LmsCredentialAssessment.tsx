"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QuestionField } from "@/features/certifications/components/quiz-shared";
import type { PublicQuestion } from "@/features/certifications/questions";
import { lmsLinks } from "../links";
import { panel, primary, secondary } from "./workspaceStyles";

type Attempt = { score: number; total: number; passed: boolean };

export function LmsCredentialAssessment({ slug, assessment, recentAttempt, canIssue }: {
  slug: string; assessment: { questions: PublicQuestion[]; passPercent: number } | null; recentAttempt: Attempt | null; canIssue: boolean;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [attempt, setAttempt] = useState(recentAttempt);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const canSubmit = canIssue || (!!assessment && assessment.questions.every(({ id }) => answers[id] !== undefined));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/lms/certifications/${encodeURIComponent(slug)}/assessment`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(assessment?.questions.map(({ id }) => ({ id, selected: answers[id] })) ?? []),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Assessment could not be saved.");
      setAttempt(data.attempt ?? attempt);
      setCode(data.code);
      if (data.code) router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Assessment could not be saved.");
    } finally { setBusy(false); }
  }

  return <section className={`${panel} space-y-5`} aria-labelledby="credential-assessment">
    <h2 className="font-serif text-2xl text-cream" id="credential-assessment">{canIssue || code ? "Preparation certificate" : "Bootcamp assessment"}</h2>
    {attempt && <p role="status" className="text-sm text-text-muted">{attempt.passed ? "Passed" : "Try again"} · {attempt.score} of {attempt.total} correct</p>}
    {code ? <Link className={primary} href={lmsLinks.certificate(code)}>View certificate</Link> : <form onSubmit={submit} className="space-y-6">
      {!canIssue && assessment && <><p className="text-sm text-text-muted">{assessment.questions.length} questions · {assessment.passPercent}% required to pass</p>{assessment.questions.map((question, index) => <QuestionField key={question.id} question={question} legend={`${index + 1}. ${question.prompt}`} selected={answers[question.id]} onSelect={(selected) => setAnswers((current) => ({ ...current, [question.id]: selected }))} disabled={busy} />)}</>}
      <div className="flex flex-wrap gap-3"><button type="submit" className={primary} disabled={!canSubmit || busy}>{canIssue ? "Generate certificate" : "Submit assessment"}</button>{attempt && !attempt.passed && <button type="button" className={secondary} onClick={() => { setAnswers({}); setAttempt(null); }}>Retry</button>}</div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    </form>}
  </section>;
}
