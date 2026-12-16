import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { certificationDomainHref, certificationHref, type SectionSlug } from "../navigation";
import type { Certification } from "../types";

const officialPolicies = "https://aws.amazon.com/certification/policies/before-testing/";
const awsFaq = "https://aws.amazon.com/certification/faqs/";

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} className="inline-flex min-h-11 items-center gap-2 text-sm text-cream underline decoration-cream/30 underline-offset-4 hover:decoration-orange">
      {children}
      <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-orange" />
    </a>
  );
}

export function OfficialResources({ certification }: { certification: Certification }) {
  return (
    <section aria-labelledby="official-resources" className="space-y-2 border-t border-black-line pt-5">
      <h2 id="official-resources" className="font-serif text-2xl text-cream">Official resources</h2>
      <ul className="grid gap-x-5 sm:grid-cols-2">
        {[...certification.resources, { label: "AWS exam pricing and delivery policies", href: officialPolicies }, { label: "AWS Skill Builder", href: "https://skillbuilder.aws/" }].map(({ href, label }) => (
          <li key={href}><ExternalLink href={href}>{label}</ExternalLink></li>
        ))}
      </ul>
    </section>
  );
}

export function Overview({ certification, workspace = false }: { certification: Certification; workspace?: boolean }) {
  const domainBySlug = new Map(certification.domains.map((domain) => [domain.slug, domain]));
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="font-serif text-3xl text-cream">Certification overview</h2>
        <p className="max-w-prose text-sm leading-relaxed text-text-muted">{certification.overview}</p>
        <Button href={certificationHref(certification.slug, "exam-guide", workspace)} variant="secondary" size="sm">Read the exam guide</Button>
      </section>
      <section className="space-y-4" aria-labelledby="study-plan">
        <h2 id="study-plan" className="font-serif text-3xl text-cream">Study plan</h2>
        <ol className="divide-y divide-black-line rounded-2xl border border-black-line bg-black-raised px-5">
          {certification.plan.map((step) => (
            <li key={step.title} className="space-y-2 py-5">
              <h3 className="font-heading text-base font-semibold text-cream">{step.title}</h3>
              <p className="text-sm leading-relaxed text-text-muted">{step.task}</p>
              <ul className="flex flex-wrap gap-x-4">
                {step.domains.map((slug) => (
                  <li key={slug}>
                    <Link className="inline-flex min-h-11 items-center gap-1.5 text-sm text-cream underline decoration-cream/30 underline-offset-4 hover:decoration-orange" href={`${certificationHref(certification.slug, "study-guides", workspace)}#${slug}`}>
                      {domainBySlug.get(slug)?.guide.title}
                      <ArrowDownRight className="h-3.5 w-3.5 text-orange" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <Button href={certificationHref(certification.slug, "readiness-check", workspace)} size="sm">Check your readiness</Button>
      </section>
      <OfficialResources certification={certification} />
    </div>
  );
}

export function ExamGuide({ certification }: { certification: Certification }) {
  const { exam } = certification;
  const details = [
    ["Questions", String(exam.questions)],
    ["Duration", `${exam.minutes} minutes`],
    ["Scaled passing score", `${exam.passingScore} / 1,000`],
    ["Published fee", `USD ${exam.priceUsd}`],
    ["Question formats", exam.format],
    ["Delivery", "Pearson VUE test center or online proctoring"],
  ];
  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-cream">Exam details</h2>
        <dl className="grid gap-px overflow-hidden rounded-2xl border border-black-line bg-black-line sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="bg-black-raised px-4 py-4">
              <dt className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">{label}</dt>
              <dd className="mt-1 text-base text-cream">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm leading-relaxed text-text-muted">{exam.note ?? "Local pricing can vary. Confirm your exam fee with AWS before scheduling."}</p>
      </section>
      <section className="space-y-3">
        <h2 className="font-serif text-2xl text-cream">Eligibility</h2>
        <p className="max-w-prose text-sm leading-relaxed text-text-muted">{certification.eligibility}</p>
        <ExternalLink href={awsFaq}>AWS eligibility FAQ</ExternalLink>
      </section>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-cream">Exam domains and objectives</h2>
        <ul className="divide-y divide-black-line border-y border-black-line">
          {certification.domains.map((domain) => (
            <li key={domain.slug} className="py-4">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-heading text-sm font-semibold text-cream">{domain.title}</h3>
                <span className="text-sm font-semibold tabular-nums text-orange-700 dark:text-orange">{domain.weight}%</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{domain.objective}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream/10" aria-hidden="true">
                <div className="h-full rounded-full bg-orange" style={{ width: `${domain.weight}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <OfficialResources certification={certification} />
    </div>
  );
}

type ReadingSection = Extract<SectionSlug, "study-guides" | "concepts" | "case-studies" | "references" | "faq">;

export function ReadingContent({ certification, section, workspace = false }: { certification: Certification; section: ReadingSection; workspace?: boolean }) {
  const { domains, slug } = certification;
  if (section === "case-studies") {
    return (
      <div className="space-y-4">
        {certification.cases.map((item) => (
          <article key={item.title} className="space-y-3 rounded-2xl border border-black-line bg-black-raised p-5">
            <h2 className="font-serif text-2xl text-cream">{item.title}</h2>
            <p className="text-sm leading-relaxed text-text-muted">{item.scenario}</p>
            <details className="border-t border-black-line pt-2 text-sm">
              <summary className="min-h-11 cursor-pointer py-3 text-cream">Review the design decision</summary>
              <p className="mb-2 leading-relaxed text-text-muted">{item.decision}</p>
            </details>
            <Button href={`${certificationHref(slug, "study-guides", workspace)}#${item.domain}`} variant="secondary" size="sm">Review the study guide</Button>
          </article>
        ))}
      </div>
    );
  }
  if (section === "faq") {
    return (
      <div className="space-y-3">
        {certification.faq.map(({ question, answer }) => (
          <details key={question} className="rounded-2xl border border-black-line bg-black-raised px-5 py-2">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-cream">{question}</summary>
            <p className="pb-3 text-sm leading-relaxed text-text-muted">{answer}</p>
          </details>
        ))}
        <ExternalLink href={awsFaq}>Read the AWS certification FAQ</ExternalLink>
      </div>
    );
  }
  if (section === "references") {
    return (
      <div className="space-y-8">
        <section className="space-y-3">
          <h2 className="font-serif text-2xl text-cream">Decision cheat sheet</h2>
          <dl className="divide-y divide-black-line border-y border-black-line">
            {domains.map((domain) => (
              <div key={domain.slug} className="space-y-1 py-4">
                <dt className="text-sm font-semibold text-cream">{domain.title}</dt>
                <dd className="text-sm leading-relaxed text-text-muted">{domain.rule}</dd>
              </div>
            ))}
          </dl>
        </section>
        <OfficialResources certification={certification} />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {domains.map((domain) => (
        <section id={domain.slug} key={domain.slug} className="scroll-mt-28 space-y-3 rounded-2xl border border-black-line bg-black-raised p-5">
          <h2 className="font-serif text-2xl text-cream">{section === "study-guides" ? domain.guide.title : domain.title}</h2>
          {section === "study-guides" ? (
            <>
              <p className="text-sm leading-relaxed text-text-muted">{domain.guide.summary}</p>
              <h3 className="text-sm font-semibold text-cream">Try it</h3>
              <p className="text-sm leading-relaxed text-text-muted">{domain.guide.exercise}</p>
              <Button href={certificationDomainHref(slug, domain.slug, workspace)} variant="secondary" size="sm">Practice this domain</Button>
            </>
          ) : (
            <dl className="space-y-3">
              {domain.concepts.map((concept) => (
                <div key={concept.name}>
                  <dt className="text-sm font-semibold text-cream">{concept.name}</dt>
                  <dd className="text-sm leading-relaxed text-text-muted">{concept.description}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}
    </div>
  );
}
