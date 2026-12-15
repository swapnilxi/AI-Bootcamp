import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getCertification } from "@/features/certifications/catalog";
import { certificationSections, type SectionSlug } from "@/features/certifications/navigation";
import { ExamGuide, Overview, ReadingContent } from "@/features/certifications/components/CertificationContent";
import { CertificationPractice } from "@/features/certifications/components/CertificationPractice";
import { LmsWorkspaceShell, type LmsSidebarSection } from "@/features/lms";

export const dynamic = "force-dynamic";

function lmsCertHref(slug: string, section: SectionSlug) {
  return section === "overview"
    ? `/lms/certification/${slug}`
    : `/lms/certification/${slug}?section=${section}`;
}

export default async function LmsCertificationWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ section?: string; domain?: string }>;
}) {
  const { slug } = await params;
  const { section: rawSection, domain } = await searchParams;
  const certification = getCertification(slug);
  if (!certification) notFound();

  const sectionSlug = (rawSection ?? "overview") as SectionSlug;
  const currentSection = certificationSections.find((s) => s.slug === sectionSlug);
  if (!currentSection) notFound();

  const foundationSlugs: SectionSlug[] = ["overview", "exam-guide", "study-guides", "concepts"];
  const practiceSlugs: SectionSlug[] = [
    "practice",
    "domain-practice",
    "adaptive-practice",
    "readiness-check",
    "mock-exams",
  ];
  const referenceSlugs: SectionSlug[] = ["case-studies", "references", "faq"];

  const toItems = (slugs: SectionSlug[]) =>
    slugs.map((s) => {
      const meta = certificationSections.find((item) => item.slug === s)!;
      return {
        id: meta.slug,
        label: meta.label,
        href: lmsCertHref(slug, meta.slug),
      };
    });

  const sections: LmsSidebarSection[] = [
    { id: "foundations", title: "Exam Foundations", items: toItems(foundationSlugs) },
    { id: "practice", title: "Practice & Mock Exams", items: toItems(practiceSlugs) },
    { id: "reference", title: "Case Studies & Reference", items: toItems(referenceSlugs) },
  ];

  const flat = certificationSections;
  const idx = flat.findIndex((s) => s.slug === sectionSlug);
  const prev = idx > 0 ? flat[idx - 1] : null;
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
  const progressPct = Math.round(((idx + 1) / flat.length) * 100);

  return (
    <LmsWorkspaceShell
      backHref="/certifications"
      backLabel="Certifications"
      eyebrow={`LMS Certification · ${certification.code}`}
      title={certification.title}
      sidebarTitle="Exam Curriculum"
      sections={sections}
      activeItemId={sectionSlug}
      progressPct={progressPct}
      progressLabel={`${idx + 1}/${flat.length}`}
      badges={
        <span className="hidden md:inline-flex rounded-full border border-orange/30 bg-orange/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-orange">
          {certification.level}
        </span>
      }
    >
      <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-orange">
          Module {idx + 1} of {flat.length}
        </p>
        <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-cream">{currentSection.label}</h2>
      </div>

      {sectionSlug === "overview" && <Overview certification={certification} />}
      {sectionSlug === "exam-guide" && <ExamGuide certification={certification} />}
      {(sectionSlug === "study-guides" ||
        sectionSlug === "concepts" ||
        sectionSlug === "case-studies" ||
        sectionSlug === "references" ||
        sectionSlug === "faq") && <ReadingContent certification={certification} section={sectionSlug} />}
      {(sectionSlug === "practice" ||
        sectionSlug === "domain-practice" ||
        sectionSlug === "adaptive-practice" ||
        sectionSlug === "readiness-check" ||
        sectionSlug === "mock-exams") && (
        <CertificationPractice certification={certification} section={sectionSlug} domain={domain} />
      )}

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#141210] px-5 py-4">
        {prev ? (
          <Link
            href={lmsCertHref(slug, prev.slug)}
            className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {prev.label}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={lmsCertHref(slug, next.slug)}
            className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
          >
            {next.label}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </LmsWorkspaceShell>
  );
}
