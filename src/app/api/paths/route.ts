import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole, isInstructorRole } from "@/lib/roles";

const createPathSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters"),
  tagline: z.string().trim().min(5, "Tagline must be at least 5 characters"),
  description: z.string().trim().min(10, "Description must be at least 10 characters"),
  outcome: z.string().trim().min(10, "Outcome must be at least 10 characters"),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRODUCTION"]),
  estimatedWeeks: z.number().int().min(1).max(52).default(12),
  companySimulation: z.string().optional().nullable(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * GET /api/paths
 * Returns published learning paths with course and project counts.
 */
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = isAdminRole(session?.user?.role);

    const paths = await prisma.learningPath.findMany({
      where: isAdmin ? {} : { status: "PUBLISHED" },
      orderBy: { order: "asc" },
      include: {
        milestones: { orderBy: { order: "asc" } },
        _count: {
          select: {
            courses: true,
            projects: true,
          },
        },
      },
    });

    return NextResponse.json({
      count: paths.length,
      paths,
    });
  } catch (err) {
    console.error("[GET /api/paths]", err);
    return NextResponse.json({ error: "Failed to fetch learning paths" }, { status: 500 });
  }
}

/**
 * POST /api/paths
 * Creates a new learning path. Requires INSTRUCTOR or ADMIN privileges.
 */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || !isInstructorRole(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const data = createPathSchema.parse(body);

    const titlePrefix = data.companySimulation
      ? `[${data.companySimulation}] `
      : "";

    let slug = slugify(data.title);
    const existing = await prisma.learningPath.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 7)}`;

    const path = await prisma.learningPath.create({
      data: {
        slug,
        title: `${titlePrefix}${data.title}`,
        tagline: data.tagline,
        description: data.description,
        outcome: data.outcome,
        difficulty: data.difficulty,
        estimatedWeeks: data.estimatedWeeks,
        status: "PUBLISHED",
        order: 999,
      },
    });

    return NextResponse.json({ path }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 400 });
    }
    console.error("[POST /api/paths]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
