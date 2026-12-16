import "server-only";
import { recordLmsEvent } from "./analytics";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCertification } from "@/features/certifications/catalog";
import { getPublicQuestions } from "@/features/certifications/questions";

const tracks: Record<string, { title: string; requiredCourses: string[]; passPercent?: number }> = {
  "aws-ai-practitioner": { title: "AI Practitioner Exam Preparation", requiredCourses: ["generative-ai-llms"], passPercent: 75 },
  "aws-ml-engineer-associate": { title: "Machine Learning Engineer Exam Preparation", requiredCourses: ["machine-learning-foundations", "production-ai-engineering"], passPercent: 75 },
};

export async function credentialProgress(slug: string, userId?: string) {
  const track = tracks[slug];
  const certification = getCertification(slug);
  if (!track || !certification) return null;
  const courses = await prisma.course.findMany({
    where: { slug: { in: track.requiredCourses }, isPublished: true, approvalStatus: "APPROVED" },
    select: { slug: true, title: true, lessons: { where: { approvalStatus: "APPROVED" }, select: { id: true } } },
  });
  const [rows, credential, recentAttempt, passingAttempt] = userId ? await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId, completedAt: { not: null }, lesson: { course: { slug: { in: track.requiredCourses }, enrollments: { some: { userId } } } } }, select: { lessonId: true } }),
    prisma.lmsCredential.findUnique({ where: { userId_slug: { userId, slug } } }),
    prisma.lmsCredentialAttempt.findFirst({ where: { userId, slug }, orderBy: { createdAt: "desc" }, select: { score: true, total: true, passed: true } }),
    prisma.lmsCredentialAttempt.findFirst({ where: { userId, slug, passed: true }, select: { id: true } }),
  ]) : [[], null, null, null] as const;
  const completed = new Set(rows.map((row) => row.lessonId));
  const requirements = track.requiredCourses.map((requiredSlug) => {
    const course = courses.find((item) => item.slug === requiredSlug);
    const total = course?.lessons.length ?? 0;
    const done = course?.lessons.filter((lesson) => completed.has(lesson.id)).length ?? 0;
    return { slug: requiredSlug, title: course?.title ?? requiredSlug, available: !!course, total, done, complete: total > 0 && total === done };
  });
  const eligible = requirements.every((requirement) => requirement.complete);
  const assessment = track.passPercent === undefined ? null : { passPercent: track.passPercent, questions: getPublicQuestions(certification, "readiness") };
  const totalCount = requirements.length + Number(!!assessment);
  const completedCount = credential ? totalCount : requirements.filter((requirement) => requirement.complete).length + (assessment && passingAttempt ? 1 : 0);
  return { track, certification, requirements, eligible, assessment, credential, recentAttempt, completedCount, totalCount, canIssue: eligible && (!assessment || !!passingAttempt) };
}

export async function issueCredential(input: { slug: string; title: string; userId: string; recipientName: string }) {
  return prisma.$transaction(async (tx) => {
    const credential = await tx.lmsCredential.upsert({
      where: { userId_slug: { userId: input.userId, slug: input.slug } },
      create: { ...input, code: `AIB-PREP-${randomUUID().split("-").join("").toUpperCase()}` },
      update: { userId: input.userId },
    });
    await recordLmsEvent({ name: "cert_issued", userId: input.userId, subjectId: credential.code, properties: { certification: input.slug } }, tx);
    return credential;
  });
}
