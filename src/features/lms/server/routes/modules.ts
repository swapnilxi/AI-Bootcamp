import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveCourseAndAccess } from "../access";
import { moduleCreateSchema, moduleUpdateSchema } from "../../schemas/lms";

interface CourseRouteParams {
  params: Promise<{ courseId: string }>;
}

interface ModuleRouteParams {
  params: Promise<{ courseId: string; moduleId: string }>;
}

export async function GET(_req: Request, { params }: CourseRouteParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    const modules = await prisma.module.findMany({
      where: { courseId: resolved.data.course.id },
      orderBy: { order: "asc" },
      include: {
        lessons: {
          orderBy: { order: "asc" },
          select: { id: true, title: true, durationMinutes: true, order: true, isPreview: true, approvalStatus: true },
        },
      },
    });

    return NextResponse.json({ modules });
  } catch (error) {
    console.error("GET modules error:", error);
    return NextResponse.json({ error: "Failed to load modules" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: CourseRouteParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }
    if (!resolved.data.access.canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = moduleCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid input" }, { status: 400 });
    }

    const last = await prisma.module.findFirst({
      where: { courseId: resolved.data.course.id },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const created = await prisma.module.create({
      data: {
        courseId: resolved.data.course.id,
        title: parsed.data.title,
        summary: parsed.data.summary ?? null,
        order: (last?.order ?? -1) + 1,
      },
    });

    return NextResponse.json({ module: created }, { status: 201 });
  } catch (error) {
    console.error("POST module error:", error);
    return NextResponse.json({ error: "Failed to create module" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: ModuleRouteParams) {
  try {
    const { courseId, moduleId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }
    if (!resolved.data.access.canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const mod = await prisma.module.findUnique({ where: { id: moduleId } });
    if (!mod || mod.courseId !== resolved.data.course.id) {
      return NextResponse.json({ error: "Module not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = moduleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid input" }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const m = await tx.module.update({
        where: { id: moduleId },
        data: {
          ...(parsed.data.title !== undefined && { title: parsed.data.title }),
          ...(parsed.data.summary !== undefined && { summary: parsed.data.summary }),
          ...(parsed.data.order !== undefined && { order: parsed.data.order }),
        },
      });

      if (parsed.data.lessonIds) {
        await tx.lesson.updateMany({
          where: { courseId: resolved.data.course.id, moduleId },
          data: { moduleId: null },
        });
        for (const [idx, lId] of parsed.data.lessonIds.entries()) {
          await tx.lesson.updateMany({
            where: { id: lId, courseId: resolved.data.course.id },
            data: { moduleId, order: idx },
          });
        }
      }
      return m;
    });

    return NextResponse.json({ module: updated });
  } catch (error) {
    console.error("PATCH module error:", error);
    return NextResponse.json({ error: "Failed to update module" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: ModuleRouteParams) {
  try {
    const { courseId, moduleId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }
    if (!resolved.data.access.canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const mod = await prisma.module.findUnique({ where: { id: moduleId } });
    if (!mod || mod.courseId !== resolved.data.course.id) {
      return NextResponse.json({ error: "Module not found" }, { status: 404 });
    }

    await prisma.module.delete({ where: { id: moduleId } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE module error:", error);
    return NextResponse.json({ error: "Failed to delete module" }, { status: 500 });
  }
}
