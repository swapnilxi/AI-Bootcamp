import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  COMPANY_SIMULATIONS,
  type CompanySimulationProject,
  type SimulationCompany,
} from "@/data/companySimulations";

/**
 * GET /api/simulations/[slug]
 * Fetches complete simulation project brief by slug (canonical or database).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // 1. Check canonical simulations first
    const canonical = COMPANY_SIMULATIONS.find((s) => s.slug === slug || s.id === slug);
    if (canonical) {
      return NextResponse.json({ simulation: canonical });
    }

    // 2. Check database
    const dbProject = await prisma.project.findFirst({
      where: {
        slug,
        company: { not: null },
      },
    });

    if (!dbProject) {
      return NextResponse.json({ error: "Simulation not found" }, { status: 404 });
    }

    const parsedTasks = Array.isArray(dbProject.tasks) ? (dbProject.tasks as any) : [];

    const simulation: CompanySimulationProject = {
      id: dbProject.id,
      slug: dbProject.slug,
      title: dbProject.title,
      company: (dbProject.company as SimulationCompany) || "Microsoft",
      difficulty: dbProject.difficulty as any,
      summary: dbProject.summary,
      description: dbProject.summary,
      problemStatement: dbProject.problemStatement,
      businessContext: dbProject.businessContext,
      architecture: dbProject.architecture,
      requirements: Array.isArray(dbProject.requirements) ? (dbProject.requirements as string[]) : [],
      techStack: Array.isArray(dbProject.techStack) ? (dbProject.techStack as string[]) : [],
      estimatedHours: dbProject.estimatedHours,
      status: "PUBLISHED",
      tasks: parsedTasks,
    };

    return NextResponse.json({ simulation });
  } catch (err) {
    console.error("[GET /api/simulations/[slug]]", err);
    return NextResponse.json({ error: "Failed to fetch simulation" }, { status: 500 });
  }
}
