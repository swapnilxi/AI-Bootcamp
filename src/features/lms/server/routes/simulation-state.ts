import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findSimulation } from "../simulations";

type Params = { params: Promise<{ slug: string }> };

async function context(params: Params["params"]) {
  const [{ slug }, session] = await Promise.all([params, getServerSession(authOptions)]);
  const userId = session?.user?.id;
  if (!userId) return { error: Response.json({ error: "Sign in to sync your simulation." }, { status: 401 }) };
  const simulation = await findSimulation(slug, userId);
  if (!simulation) return { error: Response.json({ error: "Simulation not found." }, { status: 404 }) };
  return { userId, simulation };
}

export async function updateSimulationTasks(req: Request, { params }: Params) {
  const access = await context(params);
  if (access.error) return access.error;
  const body = z.object({ taskId: z.string().min(1), completed: z.boolean().optional() }).safeParse(await req.json().catch(() => null));
  const task = body.success ? access.simulation.tasks.find((item) => item.id === body.data.taskId || item.title === body.data.taskId) : null;
  if (!body.success || !task) return Response.json({ error: "Task not found." }, { status: 400 });
  const key = { userId: access.userId, slug: access.simulation.slug, taskId: task.id };
  const completed = body.data.completed ?? !task.completed;
  const updated = await prisma.simulationTaskWork.upsert({ where: { userId_slug_taskId: key }, create: { ...key, completed }, update: { completed } });
  return Response.json({ ok: true, taskId: task.id, completed: updated.completed || !!updated.submittedAt });
}

export async function updateSimulationNotes(req: Request, { params }: Params) {
  const access = await context(params);
  if (access.error) return access.error;
  const body = z.object({ notes: z.string().max(50_000) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Notes must be at most 50,000 characters." }, { status: 400 });
  const key = { userId: access.userId, slug: access.simulation.slug };
  await prisma.simulationRun.upsert({ where: { userId_slug: key }, create: { ...key, notes: body.data.notes }, update: { notes: body.data.notes } });
  return Response.json({ ok: true, notes: body.data.notes });
}
