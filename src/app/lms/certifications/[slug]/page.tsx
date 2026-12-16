import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { lmsLinks } from "@/features/lms/links";
import { credentialProgress } from "@/features/lms/server/credentials";
import { LmsCredentialAssessment } from "@/features/lms/components/LmsCredentialAssessment";
import { panel, primary } from "@/features/lms/components/workspaceStyles";
import { certificationSections, type SectionSlug } from "@/features/certifications/navigation";
import { ExamGuide, Overview, ReadingContent } from "@/features/certifications/components/CertificationContent";
import { CertificationPractice } from "@/features/certifications/components/CertificationPractice";
import { LmsWorkspaceShell, type LmsSidebarSection } from "@/features/lms";

export const dynamic = "force-dynamic";

function lmsCertHref(slug: string, section: SectionSlug) {
  return lmsLinks.certification(slug, section);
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
  const session = await getServerSession(authOptions);
  const progress = await credentialProgress(slug, session?.user?.id);
  if (!progress) notFound();
  const { certification, credential, requirements, eligible, assessment, recentAttempt, completedCount, totalCount, canIssue } = progress;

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
  const progressPct = Math.floor(completedCount / Math.max(1, totalCount) * 100);

  return (
    <LmsWorkspaceShell
      backHref="/lms"
      backLabel="My Learning"
      eyebrow={`LMS Certification · ${certification.code}`}
      title={certification.title}
      sidebarTitle="Exam Curriculum"
      sections={sections}
      activeItemId={sectionSlug}
      progressPct={progressPct}
      progressLabel={`${completedCount}/${totalCount} requirements`}
      trackActivity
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

      {sectionSlug === "overview" && <>
        <section className={`${panel} space-y-4`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 className="font-serif text-3xl text-cream">AI Bootcamp preparation certificate</h2><span className="text-xs font-semibold uppercase tracking-widest text-orange">{credential ? "Earned" : eligible ? "Eligible" : "Requirements pending"}</span></div>
          <ul className="space-y-3">{requirements.map((item) => <li key={item.slug} className="flex items-center gap-3 text-sm text-text-muted">
            {item.complete ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" /> : <Circle className="h-4 w-4 shrink-0" />}
            <span className="flex-1">{item.available ? <Link className="text-cream hover:underline" href={lmsLinks.course(item.slug)}>{item.title}</Link> : item.title}</span>
            <span>{item.done}/{item.total} lessons</span>
          </li>)}{assessment && <li className="flex items-center gap-3 text-sm text-text-muted">{credential || canIssue ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" /> : <Circle className="h-4 w-4 shrink-0" />}<span>Pass the Bootcamp assessment with {assessment.passPercent}% or higher</span></li>}</ul>
          {credential && <Link className={primary} href={lmsLinks.certificate(credential.code)}>View certificate</Link>}
          {!session?.user?.id && <Link className={primary} href={`/login?callbackUrl=${encodeURIComponent(lmsCertHref(slug, "overview"))}`}>Sign in to track eligibility</Link>}
        </section>
        {eligible && !credential && <LmsCredentialAssessment slug={slug} assessment={assessment} recentAttempt={recentAttempt} canIssue={canIssue} />}
        <Overview certification={certification} workspace />
      </>}
      {sectionSlug === "exam-guide" && <ExamGuide certification={certification} />}
      {(sectionSlug === "study-guides" ||
        sectionSlug === "concepts" ||
        sectionSlug === "case-studies" ||
        sectionSlug === "references" ||
        sectionSlug === "faq") && <ReadingContent certification={certification} section={sectionSlug} workspace />}
      {(sectionSlug === "practice" ||
        sectionSlug === "domain-practice" ||
        sectionSlug === "adaptive-practice" ||
        sectionSlug === "readiness-check" ||
        sectionSlug === "mock-exams") && (
        <CertificationPractice certification={certification} section={sectionSlug} domain={domain} workspace />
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
