import { redirect } from "next/navigation";
import { lmsLinks } from "@/features/lms/links";
import { findSimulation } from "@/features/lms/server/simulations";

export default async function LegacyProjectPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ module?: string; path?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const simulation = await findSimulation(slug);
  redirect(simulation ? lmsLinks.simulation(simulation.slug) : lmsLinks.project(slug, query.module, query.path));
}
