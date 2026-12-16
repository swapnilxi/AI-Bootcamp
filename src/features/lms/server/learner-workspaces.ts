import "server-only";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { lmsLinks } from "../links";
import { getLmsPathData } from "./paths";
import { getSimulations } from "./simulations";
import { canReviewWork } from "./work";
import { workStatus } from "../work";
import type { LmsPortalData } from "../types";

export async function getLearnerWorkspaces(session: Session | null): Promise<Pick<LmsPortalData,
  "myPaths" | "myProjects" | "mySimulations" | "trackCertificates" | "learningMinutes" | "canReview" | "workspaceNext">> {
  const userId = session?.user?.id;
  if (!userId) return { myPaths: [], myProjects: [], mySimulations: [], trackCertificates: [], learningMinutes: 0, canReview: false, workspaceNext: null };
  const [pathEnrollments, projects, simulations, trackCertificates, intervals, canReview] = await Promise.all([
    prisma.pathEnrollment.findMany({ where: { userId, path: { status: "PUBLISHED" } }, orderBy: { startedAt: "desc" }, select: { path: { select: { slug: true } } } }),
    prisma.projectSubmission.findMany({ where: { userId, project: { status: "PUBLISHED", company: null } }, orderBy: { updatedAt: "desc" }, select: { stage: true, submittedAt: true, reviewedAt: true, project: { select: { slug: true, title: true } } } }),
    getSimulations(userId),
    prisma.lmsCredential.findMany({ where: { userId }, select: { code: true, title: true, issuedAt: true }, orderBy: { issuedAt: "desc" } }),
    prisma.lmsLearningInterval.count({ where: { userId } }),
    canReviewWork(session),
  ]);

  const paths = (await Promise.all(pathEnrollments.map(({ path }) => getLmsPathData(session, path.slug)))).filter((path) => path !== null);
  const myPaths = paths.map(({ path, overallPct }) => ({ id: path.slug, title: path.title, href: lmsLinks.path(path.slug), status: `${overallPct}% complete` }));
  const myProjects = projects.map(({ project, stage, submittedAt, reviewedAt }) => ({
    id: project.slug, title: project.title, href: lmsLinks.project(project.slug, submittedAt ? "submission" : stage.toLowerCase()),
    status: workStatus({ reviewedAt: reviewedAt?.toISOString() ?? null, submittedAt: submittedAt?.toISOString() ?? null }),
  }));
  const mySimulations = simulations.filter(({ started }) => started).map((simulation) => ({
    id: simulation.slug, title: simulation.title,
    href: lmsLinks.simulation(simulation.slug, simulation.tasks.find((task) => !task.completed)?.id ?? "summary"),
    status: `${simulation.tasks.filter((task) => task.completed).length}/${simulation.tasks.length} tasks complete`,
    inProgress: simulation.tasks.some((task) => !task.completed),
  }));
  const currentPath = paths.find((path) => path.next);
  const currentProject = myProjects.find((project) => project.status === "Draft");
  const currentSimulation = mySimulations.find((simulation) => simulation.inProgress);
  const workspaceNext = currentPath ? {
    title: currentPath.path.title, reason: currentPath.next?.nextLesson ? `Next lesson · ${currentPath.next.nextLesson}` : `Up next · ${currentPath.next?.title}`,
    href: currentPath.next && !currentPath.next.autoEnroll ? currentPath.next.href : lmsLinks.path(currentPath.path.slug),
    kind: "path" as const,
  } : currentProject ? { title: currentProject.title, reason: "Continue your project deliverables", href: currentProject.href, kind: "project" as const } : currentSimulation ? {
    title: currentSimulation.title, reason: currentSimulation.status, href: currentSimulation.href, kind: "simulation" as const,
  } : null;

  return { myPaths, myProjects, mySimulations, trackCertificates: trackCertificates.map((cert) => ({ ...cert, issuedAt: cert.issuedAt.toISOString() })), learningMinutes: intervals / 2, canReview, workspaceNext };
}
