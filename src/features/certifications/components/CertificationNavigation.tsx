import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { certificationHref, certificationSections, type SectionSlug } from "../navigation";

export function CertificationNavigation({ slug, section }: { slug: string; section: SectionSlug }) {
  const current = certificationSections.find((item) => item.slug === section);
  const links = (
    <nav aria-label="Certification sections" className="grid gap-1">
      {certificationSections.map((item) => {
        const active = item.slug === section;
        return (
          <Link
            key={item.slug}
            href={certificationHref(slug, item.slug)}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-xl border px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-orange ${
              active
                ? "border-orange/30 bg-orange/10 font-semibold text-cream"
                : "border-transparent text-text-muted hover:border-black-line hover:bg-cream/[0.04] hover:text-cream"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <aside className="self-start">
      <div className="hidden rounded-2xl border border-black-line bg-black-raised p-2 lg:block">{links}</div>
      <details key={section} className="group rounded-2xl border border-black-line bg-black-raised p-2 lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm text-cream [&::-webkit-details-marker]:hidden">
          <span><span className="text-text-muted">Sections · </span>{current?.label}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-orange transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        {links}
      </details>
    </aside>
  );
}
