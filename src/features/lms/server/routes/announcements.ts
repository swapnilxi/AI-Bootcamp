import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyUserId } from "@/lib/notify/dispatch";
import { resolveCourseAndAccess } from "../access";
import { announcementCreateSchema } from "../../schemas/lms";

interface CourseParams {
  params: Promise<{ courseId: string }>;
}

export async function GET(_req: Request, { params }: CourseParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    const rows = await prisma.courseAnnouncement.findMany({
      where: { courseId: resolved.data.course.id },
      orderBy: { createdAt: "desc" },
      include: { author: { select: { name: true, avatarUrl: true } } },
    });

    return NextResponse.json({
      announcements: rows.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        authorName: a.author.name,
        authorAvatar: a.author.avatarUrl,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET announcements error:", error);
    return NextResponse.json({ error: "Failed to load announcements" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: CourseParams) {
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
    const parsed = announcementCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid announcement" },
        { status: 400 }
      );
    }

    const announcement = await prisma.courseAnnouncement.create({
      data: {
        courseId: resolved.data.course.id,
        authorId: session.user.id,
        title: parsed.data.title,
        body: parsed.data.body,
      },
      include: { author: { select: { name: true, avatarUrl: true } } },
    });

    // Notify enrolled students in-app
    const enrollments = await prisma.enrollment.findMany({
      where: { courseId: resolved.data.course.id },
      select: { userId: true },
    });
    await Promise.all(
      enrollments
        .filter((e) => e.userId !== session.user.id)
        .map((e) =>
          notifyUserId(e.userId, {
            kind: "course_announcement",
            title: `${resolved.data.course.title}: ${parsed.data.title}`,
            body: parsed.data.body.slice(0, 180),
            href: `/lms/learn/${resolved.data.course.id}`,
            email: false,
          }).catch(() => {})
        )
    );

    return NextResponse.json(
      {
        announcement: {
          id: announcement.id,
          title: announcement.title,
          body: announcement.body,
          authorName: announcement.author.name,
          authorAvatar: announcement.author.avatarUrl,
          createdAt: announcement.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST announcement error:", error);
    return NextResponse.json({ error: "Failed to publish announcement" }, { status: 500 });
  }
}
