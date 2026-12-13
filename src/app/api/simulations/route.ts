import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isInstructorRole } from "@/lib/roles";
import {
  COMPANY_SIMULATIONS,
  type CompanySimulationProject,
  type SimulationCompany,
} from "@/data/companySimulations";

const createSimulationSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters"),
  company: z.enum(["Microsoft", "Apple"]),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRODUCTION"]),
  estimatedHours: z.number().int().min(1).max(200).default(12),
  problemStatement: z.string().min(10).optional(),
  businessContext: z.string().min(5).optional(),
  architecture: z.string().min(5).optional(),
  techStack: z.array(z.string()).default(["Next.js", "TypeScript", "Python"]),
  tasks: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().trim().min(1),
        detail: z.string().trim().min(1),
        completed: z.boolean().default(false),
        stage: z.enum(["REQUIREMENTS", "ARCHITECTURE", "IMPLEMENTATION", "TESTING", "DEPLOYMENT"]),
      })
    )
    .optional(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * GET /api/simulations
 * Returns company simulation projects (seeded + database authored).
 * Query parameters:
 *  - company: "Microsoft" | "Apple"
 *  - difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PRODUCTION"
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const companyFilter = searchParams.get("company");
    const difficultyFilter = searchParams.get("difficulty");

    // 1. Fetch any database-created simulation projects
    const dbSimulations = await prisma.project.findMany({
      where: {
        company: { not: null },
        status: "PUBLISHED",
      },
      orderBy: [{ difficulty: "asc" }, { order: "asc" }],
    });

    const formattedDbSims: CompanySimulationProject[] = dbSimulations.map((p) => {
      const parsedTasks = Array.isArray(p.tasks) ? (p.tasks as any) : [];
      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        company: (p.company as SimulationCompany) || "Microsoft",
        difficulty: p.difficulty as any,
        summary: p.summary,
        description: p.summary,
        problemStatement: p.problemStatement,
        businessContext: p.businessContext,
        architecture: p.architecture,
        requirements: Array.isArray(p.requirements) ? (p.requirements as string[]) : [],
        techStack: Array.isArray(p.techStack) ? (p.techStack as string[]) : [],
        estimatedHours: p.estimatedHours,
        status: "PUBLISHED",
        tasks: parsedTasks.length > 0 ? parsedTasks : [
          {
            id: `${p.id}-t1`,
            title: "Review system architecture brief",
            detail: "Review system architecture brief and engineering design specifications.",
            completed: false,
            stage: "ARCHITECTURE",
          },
          {
            id: `${p.id}-t2`,
            title: "Implement core simulation components",
            detail: "Implement core simulation components and platform integration.",
            completed: false,
            stage: "IMPLEMENTATION",
          },
          {
            id: `${p.id}-t3`,
            title: "Run end-to-end evaluation suite",
            detail: "Run end-to-end evaluation suite and performance benchmarks.",
            completed: false,
            stage: "TESTING",
          },
        ],
      };
    });

    // 2. Merge canonical and database simulations, deduplicating by slug/id
    const combined = [...COMPANY_SIMULATIONS];
    for (const sim of formattedDbSims) {
      if (!combined.some((c) => c.slug === sim.slug || c.id === sim.id)) {
        combined.push(sim);
      }
    }

    // 3. Apply filters
    let results = combined;
    if (companyFilter && companyFilter.toUpperCase() !== "ALL") {
      results = results.filter(
        (s) => s.company.toLowerCase() === companyFilter.toLowerCase()
      );
    }
    if (difficultyFilter) {
      results = results.filter(
        (s) => s.difficulty.toLowerCase() === difficultyFilter.toLowerCase()
      );
    }

    return NextResponse.json({
      count: results.length,
      simulations: results,
    });
  } catch (err) {
    console.error("[GET /api/simulations]", err);
    return NextResponse.json({ error: "Failed to fetch simulations" }, { status: 500 });
  }
}

/**
 * POST /api/simulations
 * Creates a new company simulation project. Requires INSTRUCTOR or ADMIN role.
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || !isInstructorRole(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const data = createSimulationSchema.parse(body);

    let slug = slugify(data.title);
    const existing = await prisma.project.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 7)}`;

    const defaultTasks = [
      {
        id: `t1-${Date.now()}`,
        title: "Review system architecture brief",
        detail: "Review system architecture brief and engineering design specifications.",
        completed: false,
        stage: "ARCHITECTURE",
      },
      {
        id: `t2-${Date.now()}`,
        title: "Implement core simulation components",
        detail: "Implement core simulation components and platform integration.",
        completed: false,
        stage: "IMPLEMENTATION",
      },
      {
        id: `t3-${Date.now()}`,
        title: "Run end-to-end evaluation suite",
        detail: "Run end-to-end evaluation suite and performance benchmarks.",
        completed: false,
        stage: "TESTING",
      },
    ];

    const project = await prisma.project.create({
      data: {
        slug,
        title: data.title,
        summary: data.summary,
        company: data.company,
        difficulty: data.difficulty,
        estimatedHours: data.estimatedHours,
        isCapstone: false,
        problemStatement:
          data.problemStatement ||
          `Deliver production engineering components modeled on ${data.company} AI standards.`,
        businessContext:
          data.businessContext ||
          `Simulate building within ${data.company} production infrastructure and telemetry constraints.`,
        architecture: data.architecture || "To be engineered during implementation.",
        techStack: data.techStack,
        tasks: (data.tasks as any) || defaultTasks,
        status: "PUBLISHED",
      },
    });

    const formattedSimulation: CompanySimulationProject = {
      id: project.id,
      slug: project.slug,
      title: project.title,
      company: project.company as SimulationCompany,
      difficulty: project.difficulty as any,
      summary: project.summary,
      description: project.summary,
      problemStatement: project.problemStatement,
      businessContext: project.businessContext,
      architecture: project.architecture,
      requirements: ["Pass test evaluations", "Follow company privacy architecture"],
      techStack: project.techStack as string[],
      estimatedHours: project.estimatedHours,
      status: "PUBLISHED",
      tasks: (project.tasks as any) || defaultTasks,
    };

    return NextResponse.json({ simulation: formattedSimulation }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("[POST /api/simulations]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
