import "server-only";
import crypto from "node:crypto";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { recordLmsEvent } from "./analytics";
import { recordLearningDay } from "./learning-day";
import { getClassAccess, type ClassAccess } from "@/features/courses/server";

export interface ResolvedCourse {
  course: {
    id: string;
    slug: string;
    title: string;
    description: string;
    syllabus: string | null;
    content: string;
    kind: string;
    difficulty: string;
    estimatedHours: number;
    objectives: unknown;
    technologies: unknown;
    prerequisites: unknown;
    price: unknown;
    isSubscriberOnly: boolean;
    isPasswordProtected: boolean;
    instructorId: string;
    approvalStatus: string;
    isPublished: boolean;
    path: { id: string; title: string; slug: string } | null;
    instructor: {
      id: string;
      name: string | null;
      avatarUrl: string | null;
      bio: string | null;
      specialties: string | null;
    } | null;
  };
  access: ClassAccess;
}

export async function resolveCourseAndAccess(
  session: Session | null,
  idOrSlug: string
): Promise<{ ok: true; data: ResolvedCourse } | { ok: false; status: number; error: string }> {
  const course = await prisma.course.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    include: {
      path: { select: { id: true, title: true, slug: true } },
      instructor: {
        select: { id: true, name: true, avatarUrl: true, bio: true, specialties: true },
      },
    },
  });

  if (!course) {
    return { ok: false, status: 404, error: "Course not found" };
  }

  const access = await getClassAccess(session, course);
  if ((course.approvalStatus !== "APPROVED" || !course.isPublished) && !access.canManage) {
    return { ok: false, status: 403, error: "This course is currently under review." };
  }

  return { ok: true, data: { course, access } };
}

export async function resolveLessonAccess(session: Session | null, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      course: {
        select: {
          id: true,
          title: true,
          instructorId: true,
          isPasswordProtected: true,
          isSubscriberOnly: true,
          approvalStatus: true,
          isPublished: true,
        },
      },
    },
  });

  if (!lesson) {
    return { ok: false as const, status: 404, error: "Lesson not found" };
  }

  const access = await getClassAccess(session, lesson.course);
  if ((lesson.approvalStatus !== "APPROVED" || !lesson.course.isPublished) && !access.canManage) {
    return { ok: false as const, status: 403, error: "This lesson is not yet published." };
  }

  if (!access.canViewContent && !lesson.isPreview) {
    return { ok: false as const, status: 403, error: "Enroll in this course to access this lesson." };
  }

  return { ok: true as const, lesson, access };
}

/** Updates enrollment resume cursor (`lastLessonId`, `lastAccessedAt`). */
export async function touchEnrollmentResume(userId: string, courseId: string, lessonId: string, observedAt = new Date()) {
  await prisma.enrollment.updateMany({
    where: { userId, courseId, OR: [{ lastAccessedAt: null }, { lastAccessedAt: { lte: observedAt } }] },
    data: { lastLessonId: lessonId, lastAccessedAt: observedAt },
  });
}

/** Awards XP and updates daily learning streak cleanly. */
export async function awardLearningXp(userId: string, xpDelta: number) {
  if (xpDelta >= 0) {
    await prisma.user.updateMany({ where: { id: userId }, data: { xp: { increment: xpDelta } } });
  } else {
    await prisma.$executeRaw`UPDATE "User" SET "xp" = max(0, "xp" + ${xpDelta}), "updatedAt" = ${new Date()} WHERE "id" = ${userId}`;
  }
  await recordLearningDay(userId);
}

/**
 * Checks if the learner has completed all approved lessons in `courseId`;
 * if so, idempotently creates and returns a verifiable `Certificate`.
 */
export async function ensureCourseCertificate(userId: string, courseId: string) {
  const existing = await prisma.certificate.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (existing) return existing;

  const [course, lessons, user] = await Promise.all([
    prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true, instructor: { select: { name: true } } },
    }),
    prisma.lesson.findMany({
      where: { courseId, approvalStatus: "APPROVED" },
      select: { id: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
  ]);

  if (!course || lessons.length === 0 || !user) return null;

  const doneCount = await prisma.lessonProgress.count({
    where: { userId, lessonId: { in: lessons.map((l) => l.id) }, completedAt: { not: null } },
  });

  if (doneCount < lessons.length) return null;

  const year = new Date().getFullYear();
  const token = crypto.randomBytes(4).toString("hex").toUpperCase();
  const code = `AIB-${year}-${token}`;

  return prisma.$transaction(async (tx) => {
    const cert = await tx.certificate.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: { code, userId, courseId, recipientName: user.name?.trim() || user.email.split("@")[0] || "AI Engineer", courseTitle: course.title, instructorName: course.instructor?.name ?? null },
      update: { userId },
    });
    if (await recordLmsEvent({ name: "cert_issued", userId, subjectId: cert.id, properties: { courseId } }, tx)) {
      await tx.user.update({ where: { id: userId }, data: { xp: { increment: 100 } } });
    }
    return cert;
  });
}
