import { lmsLinks } from "@/features/lms/links";

export const certificationSections = [
  { slug: "overview", label: "Overview" },
  { slug: "exam-guide", label: "Exam Guide" },
  { slug: "study-guides", label: "Study Guides" },
  { slug: "concepts", label: "Concepts" },
  { slug: "practice", label: "Practice" },
  { slug: "domain-practice", label: "Domain Practice" },
  { slug: "adaptive-practice", label: "Adaptive Practice" },
  { slug: "readiness-check", label: "Readiness Check" },
  { slug: "mock-exams", label: "Mock Exams" },
  { slug: "case-studies", label: "Case Studies" },
  { slug: "references", label: "References / Cheat Sheets" },
  { slug: "faq", label: "FAQ" },
] as const;

export type SectionSlug = (typeof certificationSections)[number]["slug"];

export function certificationHref(slug: string, section: SectionSlug = "overview", workspace = false) {
  if (workspace) return lmsLinks.certification(slug, section);
  const base = `/certifications/${slug}`;
  return section === "overview" ? base : `${base}/${section}`;
}

export function certificationDomainHref(slug: string, domain: string, workspace = false) {
  return `${certificationHref(slug, "domain-practice", workspace)}${workspace ? "&" : "?"}domain=${encodeURIComponent(domain)}`;
}
