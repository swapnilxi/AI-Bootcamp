import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { certifications } from "@/features/certifications/catalog";
import { certificationHref } from "@/features/certifications/navigation";

export const metadata: Metadata = {
  title: "AI Certifications",
  description: "Compare AI certification exams and prepare with exam objectives, study plans, domain practice, and timed mini mocks.",
  other: { "page-type": "software", "site-kind": "software" },
};

export default function CertificationsPage() {
  return (
    <div className="wrap mx-auto w-full max-w-6xl space-y-8 px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
      <section aria-labelledby="catalogue-title" className="relative overflow-hidden rounded-3xl border border-black-line bg-[linear-gradient(180deg,var(--black-raised),var(--black))] p-6 sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_4%,rgba(249,115,22,0.6)_45%,transparent_94%)]" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.6fr)] lg:items-center lg:gap-10">
          <div>
            <h1 id="catalogue-title" className="font-serif text-4xl leading-tight text-cream sm:text-6xl">AI certifications</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted sm:text-base">Compare two AWS exams, review their objectives, and follow a study plan built around each exam’s domains.</p>
            <Button href="#certification-tracks" size="sm" className="mt-5 gap-2">
              Explore certifications <ArrowDown aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
          <dl className="min-w-0 divide-y divide-black-line rounded-2xl border border-black-line bg-black-card/70 px-4 sm:px-5">
            {certifications.map(({ code, exam }) => (
              <div key={code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3">
                <dt className="text-sm font-semibold text-cream">{code}{exam.phase && ` · ${exam.phase}`}</dt>
                <dd className="flex items-center gap-1.5 text-xs tabular-nums text-text-muted">
                  <Clock3 aria-hidden="true" className="h-3.5 w-3.5 text-orange" /> {exam.minutes} min
                </dd>
                <dd className="col-span-2 text-xs text-text-muted">{exam.questions} questions</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section id="certification-tracks" aria-labelledby="tracks-title" className="scroll-mt-28 space-y-4">
        <h2 id="tracks-title" className="font-serif text-3xl text-cream">Choose your certification</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {certifications.map((certification) => (
            <li key={certification.slug}>
              <Link href={certificationHref(certification.slug)} className="editorial-card glow-tl group flex h-full flex-col gap-4 rounded-3xl border border-black-line p-6 transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-orange">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-orange-700 dark:text-orange">{certification.level}</p>
                  <ArrowUpRight aria-hidden="true" className="h-5 w-5 shrink-0 text-orange transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <h3 className="font-serif text-2xl leading-tight text-cream sm:text-3xl">{certification.title}</h3>
                <p className="flex-1 text-sm leading-relaxed text-text-muted">{certification.overview}</p>
                <p className="border-t border-black-line pt-4 text-xs text-text-muted">{certification.domains.length} domains · {certification.plan.length}-week study plan</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
