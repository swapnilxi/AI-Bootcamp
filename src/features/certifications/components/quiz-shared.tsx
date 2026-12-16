import Link from "next/link";
import type { Grade, PublicQuestion } from "../questions";
import { certificationDomainHref } from "../navigation";

export async function submitAnswers(slug: string, answers: { id: string; selected: number | null }[]): Promise<Grade[]> {
  const response = await fetch(`/api/certifications/${slug}/grade`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answers),
  });
  if (!response.ok) throw new Error("Could not grade the answers. Try again.");
  return (await response.json()).grades;
}

export function QuestionField({ question, legend, selected, onSelect, disabled }: {
  question: PublicQuestion;
  legend: string;
  selected?: number;
  onSelect: (choice: number) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-2">
      <legend className="mb-3 text-base font-medium leading-relaxed text-cream">{legend}</legend>
      {question.choices.map((choice, index) => (
        <label key={choice} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-black-line bg-cream/[0.02] px-4 py-2.5 text-sm text-text-muted transition-colors has-[:checked]:border-orange/70 has-[:checked]:text-cream">
          <input
            type="radio"
            name={question.id}
            checked={index === selected}
            onChange={() => onSelect(index)}
            className="h-4 w-4 shrink-0 accent-orange focus-visible:outline-orange"
          />
          {choice}
        </label>
      ))}
    </fieldset>
  );
}

export function AnswerReview({ grade }: { grade: Grade }) {
  const isCorrect = grade.correct === grade.selected;
  return (
    <div className="space-y-1 text-sm leading-relaxed text-text-muted">
      <p className={isCorrect ? "font-semibold text-emerald-700 dark:text-emerald-300" : "font-semibold text-orange-700 dark:text-orange"}>
        {isCorrect ? "Correct" : grade.selected === null ? "Unanswered" : "Incorrect"}
      </p>
      {!isCorrect && <p>Correct answer · {grade.choices[grade.correct]}</p>}
      <p>{grade.explanation}</p>
    </div>
  );
}

export function QuizResults({ slug, grades, domainLabels, workspace }: { slug: string; grades: Grade[]; domainLabels: Record<string, string>; workspace?: boolean }) {
  const totalCorrect = grades.filter((grade) => grade.correct === grade.selected).length;
  const byDomain = new Map<string, { correct: number; total: number }>();
  for (const grade of grades) {
    const counts = byDomain.get(grade.domain) ?? { correct: 0, total: 0 };
    counts.total++;
    if (grade.correct === grade.selected) counts.correct++;
    byDomain.set(grade.domain, counts);
  }
  return (
    <section className="space-y-5 rounded-2xl border border-black-line bg-black-raised p-5 sm:p-7" aria-labelledby="quiz-results">
      <h3 id="quiz-results" className="font-serif text-2xl text-cream">Results</h3>
      <p role="status" className="text-sm text-text-muted">{totalCorrect} of {grades.length} correct · {Math.round(totalCorrect / grades.length * 100)}% practice accuracy</p>
      <ul className="divide-y divide-black-line border-y border-black-line">
        {[...byDomain].map(([domain, counts]) => (
          <li className="flex flex-wrap items-center justify-between gap-x-3 py-2 text-sm text-text-muted" key={domain}>
            <Link className="inline-flex min-h-11 items-center text-cream underline decoration-cream/30 underline-offset-4 hover:decoration-orange" href={certificationDomainHref(slug, domain, workspace)}>
              {domainLabels[domain]}
            </Link>
            <span>{counts.correct}/{counts.total} correct</span>
          </li>
        ))}
      </ul>
      <ol className="space-y-4">
        {grades.map((grade) => (
          <li key={grade.id}>
            <details className="rounded-xl border border-black-line px-4 py-2">
              <summary className="cursor-pointer py-2 text-sm font-medium text-cream">{grade.prompt}</summary>
              <div className="pb-3">
                <AnswerReview grade={grade} />
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
