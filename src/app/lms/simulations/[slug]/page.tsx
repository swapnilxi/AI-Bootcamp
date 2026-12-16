import { notFound } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findSimulation } from "@/features/lms/server/simulations";
import { summarizeWork, workFields } from "@/features/lms/server/work";
import { LmsSimulationWorkspace } from "@/features/lms/components/LmsSimulationWorkspace";

export default async function SimulationPage({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ task?: string }>;
}) {
  const [{ slug }, { task }, session] = await Promise.all([params, searchParams, getServerSession(authOptions)]);
  const userId = session?.user?.id;
  const simulation = await findSimulation(slug, userId);
  if (!simulation || (task && task !== "summary" && !simulation.tasks.some((item) => item.id === task))) notFound();
  const rows = userId ? await prisma.simulationTaskWork.findMany({ where: { userId, slug: simulation.slug }, select: { taskId: true, ...workFields } }) : [];
  const work = Object.fromEntries(rows.map((row) => [row.taskId, summarizeWork(row)]));
  return <LmsSimulationWorkspace key={`${simulation.slug}:${task ?? "brief"}`} simulation={simulation} activeId={task ?? "brief"} work={work} signedIn={!!userId} />;
}
