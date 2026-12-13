import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole, isInstructorRole } from "@/lib/roles";

const createProjectSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  summary: z.string().trim().min(10, "Summary must be at least 10 characters"),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRODUCTION"]),
  companySimulation: z.string().optional().nullable(),
  estimatedHours: z.number().int().min(1).max(200).default(8),
  isCapstone: z.boolean().default(false),
  problemStatement: z.string().min(10).default("To be defined during implementation."),
  businessContext: z.string().min(5).default("Production architecture scenario."),
  architecture: z.string().min(5).default("To be engineered during implementation."),
  techStack: z.array(z.string()).default([]),
  pathId: z.string().optional().nullable(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * GET /api/projects
 * Lists projects with optional filtering by pathId, company, and difficulty.
 * Public users receive PUBLISHED projects. Instructors/Admins can see all.
 */
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(req.url);
    const pathId = searchParams.get("pathId");
    const company = searchParams.get("company");
    const difficulty = searchParams.get("difficulty");
    const isInstructor = isInstructorRole(session?.user?.role);
    const isAdmin = isAdminRole(session?.user?.role);

    const projects = await prisma.project.findMany({
      where: {
        ...(pathId ? { pathId } : {}),
        ...(company ? { company: { equals: company } } : {}),
        ...(difficulty ? { difficulty: difficulty as any } : {}),
        ...(isAdmin ? {} : { status: "PUBLISHED" }),
      },
      orderBy: [{ difficulty: "asc" }, { order: "asc" }],
      include: {
        path: { select: { id: true, slug: true, title: true } },
      },
    });

    return NextResponse.json({
      count: projects.length,
      projects,
    });
  } catch (err) {
    console.error("[GET /api/projects]", err);
    return NextResponse.json({ error: "Failed to fetch projects" }, { status: 500 });
  }
}

/**
 * POST /api/projects
 * Creates a new project (both guided projects and company simulations).
 * Requires INSTRUCTOR or ADMIN privileges.
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || !isInstructorRole(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const data = createProjectSchema.parse(body);

    let slug = slugify(data.title);
    const existing = await prisma.project.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 7)}`;

    const project = await prisma.project.create({
      data: {
        slug,
        title: data.title,
        summary: data.summary,
        company: data.companySimulation || null,
        difficulty: data.difficulty,
        estimatedHours: data.estimatedHours,
        isCapstone: data.isCapstone,
        problemStatement: data.problemStatement,
        businessContext: data.businessContext,
        architecture: data.architecture,
        techStack: data.techStack,
        status: "PUBLISHED",
        pathId: data.pathId || null,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("[POST /api/projects]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
