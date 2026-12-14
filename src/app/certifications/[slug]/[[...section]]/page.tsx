import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { certifications, getCertification } from "@/features/certifications/catalog";
import { certificationHref, certificationSections, type SectionSlug } from "@/features/certifications/navigation";
import type { Certification } from "@/features/certifications/types";
import { CertificationNavigation } from "@/features/certifications/components/CertificationNavigation";
import { ExamGuide, Overview, ReadingContent } from "@/features/certifications/components/CertificationContent";
import { CertificationPractice } from "@/features/certifications/components/CertificationPractice";

type RouteParams = { slug: string; section?: string[] };
type PageProps = {
  params: Promise<RouteParams>;
  searchParams: Promise<{ domain?: string | string[] }>;
};

export function generateStaticParams() {
  return certifications.flatMap(({ slug }) => certificationSections.map((section) => ({
    slug,
    section: section.slug === "overview" ? [] : [section.slug],
  })));
}

function resolvePage(params: RouteParams) {
  const certification = getCertification(params.slug);
  const slug = params.section?.[0] ?? "overview";
  const section = certificationSections.find((item) => item.slug === slug);
  if (!certification || !section || (params.section?.length ?? 0) > 1) notFound();
  if (slug === "overview" && params.section?.length) permanentRedirect(certificationHref(params.slug));
  return { certification, section };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { certification, section } = resolvePage(await params);
  return {
    title: section.slug === "overview" ? certification.title : `${section.label} | ${certification.code}`,
    description: certification.overview,
  };
}

function SectionContent({ certification, section, domain }: {
  certification: Certification;
  section: SectionSlug;
  domain?: string;
}) {
  switch (section) {
    case "overview":
      return <Overview certification={certification} />;
    case "exam-guide":
      return <ExamGuide certification={certification} />;
    case "study-guides":
    case "concepts":
    case "case-studies":
    case "references":
    case "faq":
      return <ReadingContent certification={certification} section={section} />;
    case "practice":
    case "domain-practice":
    case "adaptive-practice":
    case "readiness-check":
    case "mock-exams":
      return <CertificationPractice certification={certification} section={section} domain={domain} />;
  }
}

export default async function CertificationSectionPage({ params, searchParams }: PageProps) {
  const { certification, section } = resolvePage(await params);
  const domain = section.slug === "domain-practice" ? (await searchParams).domain : undefined;
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <header className="relative overflow-hidden rounded-3xl border border-black-line bg-black-raised px-5 pb-7 pt-4 sm:px-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_4%,rgba(249,115,22,0.6)_45%,transparent_94%)]" />
        <Link href="/certifications" className="inline-flex min-h-11 items-center gap-2 text-sm text-text-muted hover:text-cream">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All certifications
        </Link>
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-widest text-orange-700 dark:text-orange">{certification.code} · {certification.level}</p>
        <h1 className="mt-2 max-w-3xl font-serif text-4xl leading-tight text-cream sm:text-5xl">
          {section.slug === "overview" ? certification.title : section.label}
        </h1>
        {section.slug !== "overview" && <p className="mt-2 text-sm text-text-muted">{certification.title}</p>}
      </header>
      <div className="grid gap-6 lg:grid-cols-[14.5rem_minmax(0,1fr)] lg:gap-9">
        <CertificationNavigation slug={certification.slug} section={section.slug} />
        <div className="min-w-0">
          <SectionContent certification={certification} section={section.slug} domain={typeof domain === "string" ? domain : undefined} />
        </div>
      </div>
    </div>
  );
}
