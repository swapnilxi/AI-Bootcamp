import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type LmsEvent = {
  name: "enroll" | "lesson_start" | "lesson_complete" | "course_complete" | "quiz_submit" | "cert_issued";
  userId: string;
  subjectId: string;
  properties?: Record<string, string | number | boolean>;
};

/** The LMS analytics sink. Stable event keys also make retries harmless. */
export async function recordLmsEvent(event: LmsEvent, db: Prisma.TransactionClient = prisma) {
  const id = [event.name, event.userId, event.subjectId].map(encodeURIComponent).join(":");
  const properties = JSON.stringify(event.properties ?? {});
  const inserted = await db.$executeRaw`
    INSERT INTO "LmsAnalyticsEvent" ("id", "name", "userId", "subjectId", "properties", "createdAt")
    VALUES (${id}, ${event.name}, ${event.userId}, ${event.subjectId}, ${properties}, ${new Date()})
    ON CONFLICT ("id") DO NOTHING
  `;
  return inserted === 1;
}
