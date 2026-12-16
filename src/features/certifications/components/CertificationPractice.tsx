import Link from "next/link";
import { certificationDomainHref, type SectionSlug } from "../navigation";
import { getPublicQuestions } from "../questions";
import type { Certification } from "../types";
import { Assessment } from "./Assessment";
import { PracticeDrill } from "./PracticeDrill";

type PracticeSection = Extract<SectionSlug, "practice" | "domain-practice" | "adaptive-practice" | "readiness-check" | "mock-exams">;

export function CertificationPractice({ certification, section, domain, workspace = false }: {
  certification: Certification;
  section: PracticeSection;
  domain?: string;
  workspace?: boolean;
}) {
  const { slug, domains } = certification;
  const domainLabels = Object.fromEntries(domains.map((item) => [item.slug, item.title]));

  if (section === "mock-exams" || section === "readiness-check") {
    const mock = section === "mock-exams";
    const questions = getPublicQuestions(certification, mock ? "mock" : "readiness");
    return (
      <div className="space-y-5">
        <p className="max-w-prose text-sm leading-relaxed text-text-muted">
          {mock
            ? "Try a timed mini mock with original single-answer questions across every exam domain. Review your answers after submitting."
            : "Answer one original question per domain. Use the results to choose a domain to review next."}
        </p>
        <Assessment slug={slug} questions={questions} domainLabels={domainLabels} workspace={workspace} minutes={mock ? questions.length * 2 : undefined} />
      </div>
    );
  }

  const selected = section === "domain-practice" ? domains.find((item) => item.slug === domain) ?? domains[0] : undefined;
  const adaptive = section === "adaptive-practice";
  const questions = getPublicQuestions(certification, adaptive ? "adaptive" : "practice", selected?.slug);
  return (
    <div className="space-y-5">
      {selected ? (
        <nav aria-label="Practice by domain" className="flex flex-wrap gap-2">
          {domains.map((item) => (
            <Link
              key={item.slug}
              href={certificationDomainHref(slug, item.slug, workspace)}
              aria-current={selected.slug === item.slug ? "true" : undefined}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition-colors ${
                selected.slug === item.slug
                  ? "border-orange bg-orange text-[#0C0B0A]"
                  : "border-black-line bg-cream/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
              }`}
            >
              {item.title}
            </Link>
          ))}
        </nav>
      ) : (
        <p className="max-w-prose text-sm leading-relaxed text-text-muted">
          {adaptive
            ? "Questions adjust as you answer. Missed domains move up the queue while they have questions left."
            : "Work through original single-answer questions and read the explanation after each answer."}
        </p>
      )}
      <PracticeDrill key={selected?.slug ?? section} slug={slug} questions={questions} domainLabels={domainLabels} workspace={workspace} adaptive={adaptive} />
    </div>
  );
}
