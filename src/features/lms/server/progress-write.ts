import "server-only";
import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { notifyIfCourseCompleted } from "@/features/courses/server/notifyCreator";
import { recordLmsEvent } from "./analytics";
import { ensureCourseCertificate, touchEnrollmentResume } from "./access";
import { recordLearningDay } from "./learning-day";

type ProgressKey = { userId: string; lessonId: string };
type Course = { id: string; title: string; instructorId: string };

async function initializeProgress(db: Prisma.TransactionClient, key: ProgressKey) {
  await db.$executeRaw`
    INSERT INTO "LessonProgress" ("id", "userId", "lessonId", "lastPositionSec", "updatedAt")
    VALUES (${randomUUID()}, ${key.userId}, ${key.lessonId}, 0, ${new Date()})
    ON CONFLICT ("userId", "lessonId") DO NOTHING
  `;
}

function writePosition(db: Prisma.TransactionClient, key: ProgressKey, lastPositionSec: number, positionUpdatedAt: Date) {
  return db.lessonProgress.updateMany({
    where: { ...key, OR: [{ positionUpdatedAt: null }, { positionUpdatedAt: { lte: positionUpdatedAt } }] },
    data: { lastPositionSec, positionUpdatedAt },
  });
}

export async function storePlaybackPosition(key: ProgressKey, position: number, observedAt: Date) {
  await initializeProgress(prisma, key);
  await writePosition(prisma, key, position, observedAt);
}

export async function completeLesson(key: ProgressKey, course: Course, xp: number, position?: number, observedAt = new Date()) {
  const newlyCompleted = await prisma.$transaction(async (tx) => {
    await initializeProgress(tx, key);
    const { count } = await tx.lessonProgress.updateMany({ where: { ...key, completedAt: null }, data: { completedAt: new Date() } });
    if (position !== undefined) await writePosition(tx, key, position, observedAt);
    if (!count) return false;
    const firstCompletion = await recordLmsEvent({ name: "lesson_complete", userId: key.userId, subjectId: key.lessonId, properties: { courseId: course.id } }, tx);
    if (firstCompletion) await tx.user.update({ where: { id: key.userId }, data: { xp: { increment: xp } } });
    return true;
  });
  await touchEnrollmentResume(key.userId, course.id, key.lessonId, observedAt).catch(() => {});
  if (newlyCompleted) await recordLearningDay(key.userId).catch(() => {});
  // Check on retries too, so a transient failure can be repaired without awarding XP twice.
  const certificate = await ensureCourseCertificate(key.userId, course.id).catch((error) => {
    console.error("LMS certificate processing failed", error);
    return null;
  });
  if (certificate) await notifyCourseOnce(key.userId, course).catch(console.error);
  return certificate;
}

async function notifyCourseOnce(userId: string, course: Course) {
  const first = await recordLmsEvent({ name: "course_complete", userId, subjectId: course.id });
  if (first) await notifyIfCourseCompleted(userId, course);
}

export function observationDate(value: unknown, now = Date.now()) {
  // A future write must never pin the resume cursor or position indefinitely.
  return new Date(typeof value === "number" && value > 0 && value <= now + 30_000 ? Math.min(now, value) : now);
}
