import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { COMPANY_SIMULATIONS } from "@/data/companySimulations";

const patchTaskSchema = z.object({
  taskId: z.string().min(1),
  completed: z.boolean().optional(),
});

/**
 * PATCH /api/simulations/[slug]/tasks
 * Toggles or updates task completion in a simulation project.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json().catch(() => ({}));
    const { taskId, completed } = patchTaskSchema.parse(body);

    // If project exists in DB, update its tasks JSON
    const dbProject = await prisma.project.findFirst({
      where: { slug, company: { not: null } },
    });

    if (dbProject && Array.isArray(dbProject.tasks)) {
      const updatedTasks = (dbProject.tasks as any[]).map((t) => {
        if (t.id === taskId || t.title === taskId) {
          return {
            ...t,
            completed: completed !== undefined ? completed : !t.completed,
          };
        }
        return t;
      });

      await prisma.project.update({
        where: { id: dbProject.id },
        data: { tasks: updatedTasks },
      });

      return NextResponse.json({ ok: true, taskId, completed, tasks: updatedTasks });
    }

    // Otherwise check canonical
    const canonical = COMPANY_SIMULATIONS.find((s) => s.slug === slug || s.id === slug);
    if (!canonical) {
      return NextResponse.json({ error: "Simulation not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, taskId, completed });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("[PATCH /api/simulations/[slug]/tasks]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
