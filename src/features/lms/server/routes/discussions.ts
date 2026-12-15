import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/roles";
import { getClassAccess } from "@/features/courses/server";
import { resolveLessonAccess } from "../access";
import { discussionActionSchema, discussionCreateSchema } from "../../schemas/lms";

interface LessonParams {
  params: Promise<{ lessonId: string }>;
}

interface DiscussionParams {
  params: Promise<{ discussionId: string }>;
}

export async function GET(_req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const threads = await prisma.lessonDiscussion.findMany({
      where: { lessonId, parentId: null },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      include: {
        user: { select: { id: true, name: true, avatarUrl: true, role: true } },
        upvotes: { select: { userId: true } },
        replies: {
          orderBy: { createdAt: "asc" },
          include: {
            user: { select: { id: true, name: true, avatarUrl: true, role: true } },
          },
        },
      },
    });

    const viewerId = session?.user?.id;
    return NextResponse.json({
      discussions: threads.map((t) => ({
        id: t.id,
        lessonId: t.lessonId,
        userId: t.userId,
        userName: t.user.name,
        userAvatar: t.user.avatarUrl,
        userRole: t.user.role,
        title: t.title,
        body: t.body,
        isPinned: t.isPinned,
        isAnswered: t.isAnswered,
        upvoteCount: t.upvotes.length,
        hasUpvoted: !!viewerId && t.upvotes.some((u) => u.userId === viewerId),
        createdAt: t.createdAt.toISOString(),
        replies: t.replies.map((r) => ({
          id: r.id,
          userId: r.userId,
          userName: r.user.name,
          userAvatar: r.user.avatarUrl,
          userRole: r.user.role,
          body: r.body,
          createdAt: r.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    console.error("GET discussions error:", error);
    return NextResponse.json({ error: "Failed to load discussions" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Please sign in to post in Q&A" }, { status: 401 });
    }

    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = discussionCreateSchema.safeParse({
      ...body,
      courseId: access.lesson.course.id,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid input" }, { status: 400 });
    }

    if (parsed.data.parentId) {
      const parent = await prisma.lessonDiscussion.findUnique({
        where: { id: parsed.data.parentId },
        select: { id: true, lessonId: true },
      });
      if (!parent || parent.lessonId !== lessonId) {
        return NextResponse.json({ error: "Parent thread not found" }, { status: 404 });
      }
    }

    const created = await prisma.lessonDiscussion.create({
      data: {
        courseId: access.lesson.course.id,
        lessonId,
        userId: session.user.id,
        parentId: parsed.data.parentId ?? null,
        title: parsed.data.parentId ? null : (parsed.data.title ?? null),
        body: parsed.data.body,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true, role: true } },
      },
    });

    return NextResponse.json(
      {
        discussion: {
          id: created.id,
          lessonId: created.lessonId,
          userId: created.userId,
          userName: created.user.name,
          userAvatar: created.user.avatarUrl,
          userRole: created.user.role,
          title: created.title,
          body: created.body,
          isPinned: created.isPinned,
          isAnswered: created.isAnswered,
          upvoteCount: 0,
          hasUpvoted: false,
          createdAt: created.createdAt.toISOString(),
          replies: [],
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST discussion error:", error);
    return NextResponse.json({ error: "Failed to post question" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: DiscussionParams) {
  try {
    const { discussionId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const discussion = await prisma.lessonDiscussion.findUnique({
      where: { id: discussionId },
      include: { course: true },
    });
    if (!discussion) {
      return NextResponse.json({ error: "Discussion not found" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const parsed = discussionActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const classAccess = await getClassAccess(session, discussion.course);
    if (!classAccess.canViewContent && !classAccess.canManage) {
      return NextResponse.json({ error: "Enroll in the course to participate" }, { status: 403 });
    }

    if (parsed.data.action === "upvote") {
      const existing = await prisma.discussionUpvote.findUnique({
        where: { discussionId_userId: { discussionId, userId: session.user.id } },
      });
      if (existing) {
        await prisma.discussionUpvote.delete({ where: { id: existing.id } });
      } else {
        await prisma.discussionUpvote.create({
          data: { discussionId, userId: session.user.id },
        });
      }
      const upvoteCount = await prisma.discussionUpvote.count({ where: { discussionId } });
      return NextResponse.json({ upvoted: !existing, upvoteCount });
    }

    // markAnswered or pin: thread owner or course manager
    const canModerate = classAccess.canManage || discussion.userId === session.user.id || isAdminRole(session.user.role);
    if (!canModerate) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (parsed.data.action === "markAnswered") {
      const updated = await prisma.lessonDiscussion.update({
        where: { id: discussionId },
        data: { isAnswered: !discussion.isAnswered },
      });
      return NextResponse.json({ isAnswered: updated.isAnswered });
    }

    if (parsed.data.action === "pin") {
      if (!classAccess.canManage) {
        return NextResponse.json({ error: "Only instructors can pin threads" }, { status: 403 });
      }
      const updated = await prisma.lessonDiscussion.update({
        where: { id: discussionId },
        data: { isPinned: !discussion.isPinned },
      });
      return NextResponse.json({ isPinned: updated.isPinned });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH discussion error:", error);
    return NextResponse.json({ error: "Failed to update discussion" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: DiscussionParams) {
  try {
    const { discussionId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const discussion = await prisma.lessonDiscussion.findUnique({
      where: { id: discussionId },
      include: { course: true },
    });
    if (!discussion) {
      return NextResponse.json({ error: "Discussion not found" }, { status: 404 });
    }

    const classAccess = await getClassAccess(session, discussion.course);
    if (discussion.userId !== session.user.id && !classAccess.canManage && !isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.lessonDiscussion.delete({ where: { id: discussionId } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE discussion error:", error);
    return NextResponse.json({ error: "Failed to delete discussion" }, { status: 500 });
  }
}
