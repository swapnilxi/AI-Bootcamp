import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/learning/primitives";
import { ProjectsTabsView } from "@/components/learning/ProjectsTabsView";

export const metadata = {
  title: "AI Projects | AI Bootcamp",
  description:
    "Project-based AI learning: chatbots, RAG assistants, multi-agent research systems, company simulations, and production capstones — each with a brief, an architecture, and a task list.",
};

export const revalidate = 3600;

/** Projects surface offering both Guided Projects and Company Simulation subtabs. */
export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ difficulty: "asc" }, { order: "asc" }],
    include: { path: { select: { title: true } } },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Project-based learning"
        title="You learn AI by building AI"
        lede="Every project ships with a problem statement, the business context behind it, an architecture, a tech stack and a staged task list — the same brief you would get on a team."
      />

      {/* Subtabs: Guided Projects and Company Simulation */}
      <ProjectsTabsView projects={projects} />
    </div>
  );
}
