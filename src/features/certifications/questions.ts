import type { Certification, Question } from "./types";

export interface PublicQuestion {
  id: string;
  domain: string;
  prompt: string;
  choices: Question["choices"];
}

export interface Grade extends PublicQuestion {
  correct: number;
  selected: number | null;
  explanation: string;
}

function questionBank(certification: Certification) {
  return certification.domains.flatMap((domain) => domain.questions.map((question, index) => ({
    ...question,
    id: `${domain.slug}:${index + 1}`,
    domain: domain.slug,
    index,
  })));
}

export function getPublicQuestions(certification: Certification, mode: "practice" | "adaptive" | "readiness" | "mock", domain?: string): PublicQuestion[] {
  return questionBank(certification)
    .filter((item) => !domain || item.domain === domain)
    .filter((item) => mode === "readiness" ? item.index === 0 : mode === "mock" ? item.index > 0 : true)
    .map(({ id, domain, prompt, choices }) => ({ id, domain, prompt, choices }));
}

export function gradeQuestions(certification: Certification, answers: { id: string; selected: number | null }[]): Grade[] | null {
  const bank = new Map(questionBank(certification).map((question) => [question.id, question]));
  const graded: Grade[] = [];
  for (const { id, selected } of answers) {
    const question = bank.get(id);
    if (!question) return null;
    const { domain, prompt, choices, correct, explanation } = question;
    graded.push({ id, domain, prompt, choices, correct, selected, explanation });
  }
  return graded;
}
