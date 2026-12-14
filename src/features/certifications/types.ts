export interface Question {
  prompt: string;
  choices: readonly [string, string, string, string];
  correct: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface Domain {
  slug: string;
  title: string;
  weight: number;
  objective: string;
  guide: { title: string; summary: string; exercise: string };
  concepts: readonly { name: string; description: string }[];
  rule: string;
  questions: readonly [Question, Question, Question, ...Question[]];
}

export interface Certification {
  slug: string;
  title: string;
  level: string;
  code: string;
  overview: string;
  eligibility: string;
  exam: {
    questions: number;
    minutes: number;
    priceUsd: number;
    passingScore: number;
    format: string;
    phase?: "Beta";
    note?: string;
  };
  resources: readonly { label: string; href: string }[];
  domains: readonly Domain[];
  plan: readonly { title: string; task: string; domains: readonly string[] }[];
  cases: readonly { title: string; scenario: string; decision: string; domain: string }[];
  faq: readonly { question: string; answer: string }[];
}
