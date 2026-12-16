import { redirect } from "next/navigation";
import { lmsLinks } from "@/features/lms/links";

export default async function LegacyCertificationPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ section?: string; domain?: string }>;
}) {
  const [{ slug }, { section, domain }] = await Promise.all([params, searchParams]);
  const href = lmsLinks.certification(slug, section);
  redirect(domain ? `${href}${href.includes("?") ? "&" : "?"}domain=${encodeURIComponent(domain)}` : href);
}
