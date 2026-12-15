import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClassAccess } from "@/features/courses/server";
import { lessonResourcesUpdateSchema } from "../../schemas/lms";

interface LessonParams {
  params: Promise<{ lessonId: string }>;
}

export async function PUT(req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { course: true },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    const access = await getClassAccess(session, lesson.course);
    if (!access.canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = lessonResourcesUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid resources" },
        { status: 400 }
      );
    }

    const updated = await prisma.lesson.update({
      where: { id: lessonId },
      data: { resources: parsed.data.resources },
      select: { id: true, resources: true },
    });

    return NextResponse.json({ resources: updated.resources });
  } catch (error) {
    console.error("PUT lesson resources error:", error);
    return NextResponse.json({ error: "Failed to update resources" }, { status: 500 });
  }
}
