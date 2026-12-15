import "server-only";
import crypto from "node:crypto";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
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
export async function touchEnrollmentResume(userId: string, courseId: string, lessonId: string) {
  await prisma.enrollment.updateMany({
    where: { userId, courseId },
    data: { lastLessonId: lessonId, lastAccessedAt: new Date() },
  });
}

/** Awards XP and updates daily learning streak cleanly. */
export async function awardLearningXp(userId: string, xpDelta: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { xp: true, streakDays: true, lastActiveOn: true },
  });
  if (!user) return;

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const lastStr = user.lastActiveOn ? user.lastActiveOn.toISOString().slice(0, 10) : null;

  let nextStreak = user.streakDays;
  if (!lastStr) {
    nextStreak = 1;
  } else if (lastStr !== todayStr) {
    const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
    nextStreak = lastStr === yesterday ? user.streakDays + 1 : 1;
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      xp: Math.max(0, user.xp + xpDelta),
      streakDays: nextStreak,
      lastActiveOn: now,
    },
  });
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
    where: { userId, lessonId: { in: lessons.map((l) => l.id) } },
  });

  if (doneCount < lessons.length) return null;

  const year = new Date().getFullYear();
  const token = crypto.randomBytes(4).toString("hex").toUpperCase();
  const code = `AIB-${year}-${token}`;

  const cert = await prisma.certificate.create({
    data: {
      code,
      userId,
      courseId,
      recipientName: user.name?.trim() || user.email.split("@")[0] || "AI Engineer",
      courseTitle: course.title,
      instructorName: course.instructor?.name ?? null,
    },
  });

  await awardLearningXp(userId, 100);
  return cert;
}
