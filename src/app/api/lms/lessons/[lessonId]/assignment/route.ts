import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveLessonAccess } from "@/features/lms/server/access";
import { completeLesson } from "@/features/lms/server/progress-write";

interface RouteParams {
  params: Promise<{ lessonId: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const submission = session?.user?.id
      ? await prisma.lessonAssignmentSubmission.findUnique({
          where: { userId_lessonId: { userId: session.user.id, lessonId } },
        })
      : null;

    return NextResponse.json({
      submission: submission
        ? {
            id: submission.id,
            content: submission.content,
            repoUrl: submission.repoUrl,
            submittedAt: submission.submittedAt.toISOString(),
            updatedAt: submission.updatedAt.toISOString(),
          }
        : null,
    });
  } catch (error) {
    console.error("GET /api/lms/lessons/[lessonId]/assignment error:", error);
    return NextResponse.json({ error: "Failed to load assignment" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Please sign in to submit assignments." }, { status: 401 });
    }

    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    if (access.lesson.lessonType !== "ASSIGNMENT" && !access.lesson.assignmentPrompt) {
      return NextResponse.json({ error: "This lesson does not accept assignments." }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    const repoUrl = typeof body?.repoUrl === "string" && body.repoUrl.trim() ? body.repoUrl.trim() : null;

    if (content.length < 10) {
      return NextResponse.json(
        { error: "Please write at least 10 characters explaining your solution." },
        { status: 400 }
      );
    }

    const submission = await prisma.lessonAssignmentSubmission.upsert({
      where: { userId_lessonId: { userId: session.user.id, lessonId } },
      create: {
        userId: session.user.id,
        lessonId,
        content,
        repoUrl,
      },
      update: {
        content,
        repoUrl,
        submittedAt: new Date(),
      },
    });

    const certificate = await completeLesson({ userId: session.user.id, lessonId }, access.lesson.course, 25);

    return NextResponse.json({
      submission: {
        id: submission.id,
        content: submission.content,
        repoUrl: submission.repoUrl,
        submittedAt: submission.submittedAt.toISOString(),
        updatedAt: submission.updatedAt.toISOString(),
      },
      completed: true,
      certificate: certificate
        ? {
            id: certificate.id,
            code: certificate.code,
            courseId: certificate.courseId,
            courseTitle: certificate.courseTitle,
            recipientName: certificate.recipientName,
            instructorName: certificate.instructorName,
            issuedAt: certificate.issuedAt.toISOString(),
          }
        : null,
    });
  } catch (error) {
    console.error("POST /api/lms/lessons/[lessonId]/assignment error:", error);
    return NextResponse.json({ error: "Failed to submit assignment" }, { status: 500 });
  }
}
