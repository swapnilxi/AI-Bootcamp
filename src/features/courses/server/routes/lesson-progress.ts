import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClassAccess } from "../access";
import { touchEnrollmentResume } from "@/features/lms/server/access";
import { recordLmsEvent } from "@/features/lms/server/analytics";
import { completeLesson, observationDate, storePlaybackPosition } from "@/features/lms/server/progress-write";

interface RouteParams {
  params: Promise<{ id: string; lessonId: string }>;
}

async function authorize(params: RouteParams["params"]) {
  const { id, lessonId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "Please log in to track progress" }, { status: 401 }) };
  }

  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, include: { course: true } });
  if (!lesson || lesson.courseId !== id) {
    return { error: NextResponse.json({ error: "Lesson not found" }, { status: 404 }) };
  }

  const access = await getClassAccess(session, lesson.course);
  if (!access.canManage && (!lesson.course.isPublished || lesson.course.approvalStatus !== "APPROVED" || lesson.approvalStatus !== "APPROVED")) {
    return { error: NextResponse.json({ error: "This lesson is unavailable." }, { status: 404 }) };
  }
  if (!access.canViewContent && !lesson.isPreview) {
    return { error: NextResponse.json({ error: "Enroll in this class first" }, { status: 403 }) };
  }

  return { userId: session.user.id, lessonId, course: lesson.course, lessonType: lesson.lessonType, enrolled: access.isEnrolled };
}

/** Mark a lesson complete for the current user (idempotent). */
export async function POST(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorize(params);
    if ("error" in auth) return auth.error;

    if (auth.lessonType === "QUIZ") {
      const passed = await prisma.lessonQuizAttempt.findFirst({ where: { userId: auth.userId, lessonId: auth.lessonId, passed: true }, select: { id: true } });
      if (!passed) return NextResponse.json({ error: "Pass the quiz to complete this lesson." }, { status: 409 });
    }
    if (auth.lessonType === "ASSIGNMENT") {
      const submitted = await prisma.lessonAssignmentSubmission.findUnique({ where: { userId_lessonId: { userId: auth.userId, lessonId: auth.lessonId } }, select: { id: true } });
      if (!submitted) return NextResponse.json({ error: "Submit the assignment to complete this lesson." }, { status: 409 });
    }

    const body = await req.json().catch(() => ({}));
    const positionSec = parsePosition(body?.positionSec);
    const certificate = await completeLesson({ userId: auth.userId, lessonId: auth.lessonId }, auth.course, 15, positionSec, observationDate(body?.observedAt));

    return NextResponse.json({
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
    console.error("Mark lesson complete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/** Save video playback timestamp (and optionally mark complete) without resetting existing completion. */
export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorize(params);
    if ("error" in auth) return auth.error;

    const body = await req.json().catch(() => ({}));
    const positionSec = parsePosition(body?.positionSec);
    if (positionSec === undefined) return NextResponse.json({ error: "Invalid playback position." }, { status: 400 });
    await storePlaybackPosition({ userId: auth.userId, lessonId: auth.lessonId }, positionSec, observationDate(body?.observedAt));
    return NextResponse.json({ lastPositionSec: positionSec });
  } catch (error) {
    console.error("Save lesson position error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/** A learner opened the lesson. Prefetch and general reads stay side-effect free. */
export async function PUT(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorize(params);
    if ("error" in auth) return auth.error;
    if (!auth.enrolled) return new Response(null, { status: 204 });
    const body = await req.json().catch(() => ({}));
    await touchEnrollmentResume(auth.userId, auth.course.id, auth.lessonId, observationDate(body?.observedAt));
    await recordLmsEvent({ name: "lesson_start", userId: auth.userId, subjectId: auth.lessonId, properties: { courseId: auth.course.id } });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Lesson start failed", error);
    return NextResponse.json({ error: "Could not save your place." }, { status: 500 });
  }
}

function parsePosition(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 604_800
    ? Math.floor(value) : undefined;
}

/** Mark a lesson as not complete (preserves saved playback timestamp). */
export async function DELETE(req: Request, { params }: RouteParams) {
  try {
    const auth = await authorize(params);
    if ("error" in auth) return auth.error;

    await prisma.lessonProgress.updateMany({
      where: { userId: auth.userId, lessonId: auth.lessonId },
      data: { completedAt: null },
    });
    return NextResponse.json({ completed: false });
  } catch (error) {
    console.error("Unmark lesson error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
