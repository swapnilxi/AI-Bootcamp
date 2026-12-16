import { getSimulations } from "@/features/lms/server/simulations";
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
  const session = await getServerSession(authOptions);
  const { searchParams } = new URL(req.url);
  const company = searchParams.get("company")?.toLowerCase();
  const difficulty = searchParams.get("difficulty")?.toLowerCase();
  const simulations = (await getSimulations(session?.user?.id)).filter((simulation) =>
    (!company || company === "all" || simulation.company.toLowerCase() === company) &&
    (!difficulty || simulation.difficulty.toLowerCase() === difficulty)
  );
  return NextResponse.json({ simulations, count: simulations.length, signedIn: !!session?.user?.id });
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
