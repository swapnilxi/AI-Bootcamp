import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { COMPANY_SIMULATIONS } from "@/data/companySimulations";

const patchNotesSchema = z.object({
  notes: z.string().max(50000),
});

/**
 * PATCH /api/simulations/[slug]/notes
 * Saves or updates engineering notes for a company simulation project.
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await req.json().catch(() => ({}));
    const { notes } = patchNotesSchema.parse(body);

    const dbProject = await prisma.project.findFirst({
      where: { slug, company: { not: null } },
    });

    if (dbProject) {
      // In SQLite/Prisma, aiContext or businessContext or requirements can store note overrides
      await prisma.project.update({
        where: { id: dbProject.id },
        data: { aiContext: notes },
      });
      return NextResponse.json({ ok: true, slug, notes });
    }

    const canonical = COMPANY_SIMULATIONS.find((s) => s.slug === slug || s.id === slug);
    if (!canonical) {
      return NextResponse.json({ error: "Simulation not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, slug, notes });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("[PATCH /api/simulations/[slug]/notes]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
