import "server-only";
import { prisma } from "@/lib/prisma";

export async function findIssuedCertificate(code: string) {
  if (code.startsWith("AIB-PREP-")) {
    const row = await prisma.lmsCredential.findUnique({ where: { code } });
    return row ? { ...row, id: row.code, trackSlug: row.slug, courseId: null, courseSlug: null, courseTitle: row.title, difficulty: null, estimatedHours: null, instructorName: null } : null;
  }
  const row = await prisma.certificate.findUnique({ where: { code }, include: { course: { select: { slug: true, difficulty: true, estimatedHours: true } } } });
  if (!row) return null;
  const { course, ...certificate } = row;
  return { ...certificate, trackSlug: null, courseSlug: course.slug, difficulty: course.difficulty, estimatedHours: course.estimatedHours };
}
