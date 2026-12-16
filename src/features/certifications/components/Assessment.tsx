"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Grade, PublicQuestion } from "../questions";
import { QuestionField, QuizResults, submitAnswers } from "./quiz-shared";

type Props = {
  slug: string;
  questions: PublicQuestion[];
  domainLabels: Record<string, string>;
  minutes?: number;
  workspace?: boolean;
};

export function Assessment(props: Props) {
  const [run, setRun] = useState(0);
  return run ? (
    <AssessmentRun key={run} {...props} onRestart={() => setRun((previous) => previous + 1)} />
  ) : (
    <div className="space-y-4 rounded-2xl border border-black-line bg-black-raised p-5 sm:p-7">
      <p className="text-sm text-text-muted">
        {props.questions.length} questions{props.minutes ? ` · ${props.minutes} minutes · Auto-submits when time runs out` : " · See your accuracy by domain after submitting"}
      </p>
      <Button type="button" size="sm" onClick={() => setRun(1)}>Start {props.minutes ? "mini mock" : "readiness check"}</Button>
    </div>
  );
}

function AssessmentRun({ slug, questions, domainLabels, minutes, workspace, onRestart }: Props & { onRestart: () => void }) {
  const [deadline] = useState(() => minutes ? Date.now() + minutes * 60_000 : undefined);
  const [secondsLeft, setSecondsLeft] = useState(minutes ? minutes * 60 : undefined);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [grades, setGrades] = useState<Grade[]>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const submissionLock = useRef(false);
  const hasAutoSubmitted = useRef(false);

  const submit = useCallback(async () => {
    if (submissionLock.current) return;
    submissionLock.current = true;
    setSubmitting(true);
    setError("");
    try {
      setGrades(await submitAnswers(slug, questions.map(({ id }) => ({ id, selected: selected[id] ?? null }))));
    } catch {
      setError("Could not grade your answers. Submit again to retry.");
      submissionLock.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [questions, selected, slug]);

  useEffect(() => {
    if (deadline === undefined || grades) return;
    function tick() {
      const remaining = Math.max(0, Math.ceil(((deadline ?? 0) - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0 && !hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true;
        void submit();
      }
    }
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [deadline, submit, grades]);

  if (grades) {
    return (
      <div className="space-y-4">
        <QuizResults slug={slug} grades={grades} domainLabels={domainLabels} workspace={workspace} />
        <Button type="button" variant="secondary" size="sm" onClick={onRestart}>Start a new attempt</Button>
      </div>
    );
  }
  return (
    <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-6">
      {secondsLeft !== undefined && (
        <p className="sticky top-24 z-10 w-fit rounded-full border border-black-line bg-black-raised px-4 py-2 text-sm tabular-nums text-cream" role="timer">
          Time left · {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
        </p>
      )}
      {questions.map((question, index) => (
        <div key={question.id} className="rounded-2xl border border-black-line bg-black-raised p-5 sm:p-7">
          <QuestionField
            question={question}
            legend={`${index + 1}. ${question.prompt}`}
            selected={selected[question.id]}
            onSelect={(choice) => {
              if (deadline === undefined || Date.now() < deadline) {
                setSelected((previous) => ({ ...previous, [question.id]: choice }));
              }
            }}
            disabled={submitting || secondsLeft === 0}
          />
        </div>
      ))}
      {error && <p role="alert" className="text-sm text-orange">{error}</p>}
      <Button type="submit" size="sm" disabled={submitting}>{submitting ? "Grading…" : "Submit answers"}</Button>
    </form>
  );
}
