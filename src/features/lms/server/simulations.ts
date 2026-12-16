import "server-only";
import { COMPANY_SIMULATIONS, type CompanySimulationProject, type SimulationTask } from "@/data/companySimulations";
import { prisma } from "@/lib/prisma";

const stages = new Set(["REQUIREMENTS", "ARCHITECTURE", "IMPLEMENTATION", "TESTING", "DEPLOYMENT"]);
function strings(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function formatProject(project: Awaited<ReturnType<typeof prisma.project.findMany>>[number]): CompanySimulationProject {
  const tasks: SimulationTask[] = Array.isArray(project.tasks) ? project.tasks.flatMap((value, index) => {
    if (!value || typeof value !== "object" || Array.isArray(value) || typeof value.title !== "string" || typeof value.detail !== "string" || typeof value.stage !== "string" || !stages.has(value.stage)) return [];
    return [{ id: typeof value.id === "string" ? value.id : `${project.id}-${index}`, title: value.title, detail: value.detail, stage: value.stage as SimulationTask["stage"] }];
  }) : [];
  return {
    id: project.id, slug: project.slug, title: project.title,
    company: project.company === "Apple" ? "Apple" : "Microsoft", difficulty: project.difficulty,
    summary: project.summary, description: project.summary, problemStatement: project.problemStatement,
    businessContext: project.businessContext, architecture: project.architecture,
    requirements: strings(project.requirements), techStack: strings(project.techStack), estimatedHours: project.estimatedHours,
    starterRepoUrl: project.starterRepoUrl ?? undefined, status: "PUBLISHED", tasks,
  };
}

export async function getSimulations(userId?: string) {
  const [projects, runs, work] = await Promise.all([
    prisma.project.findMany({ where: { company: { not: null }, status: "PUBLISHED" }, orderBy: { order: "asc" } }),
    userId ? prisma.simulationRun.findMany({ where: { userId } }) : [],
    userId ? prisma.simulationTaskWork.findMany({ where: { userId }, select: { slug: true, taskId: true, completed: true, submittedAt: true } }) : [],
  ]);
  const catalog = new Map(COMPANY_SIMULATIONS.filter((project) => project.status === "PUBLISHED").map((project) => [project.slug, project]));
  for (const project of projects) if (!catalog.has(project.slug)) catalog.set(project.slug, formatProject(project));
  return Array.from(catalog.values(), (project) => ({
    ...project,
    notes: runs.find((run) => run.slug === project.slug)?.notes ?? "",
    started: runs.some((run) => run.slug === project.slug) || work.some((row) => row.slug === project.slug),
    tasks: project.tasks.map((task) => ({ ...task, completed: work.some((row) => row.slug === project.slug && row.taskId === task.id && (row.completed || !!row.submittedAt)) })),
  }));
}

export async function findSimulation(slug: string, userId?: string) {
  return (await getSimulations(userId)).find((simulation) => simulation.slug === slug || simulation.id === slug) ?? null;
}
