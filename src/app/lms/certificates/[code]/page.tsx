import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { LmsCertificateView } from "@/features/lms";

export const dynamic = "force-dynamic";

export default async function LmsCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cert = await prisma.certificate.findUnique({
    where: { code },
    include: {
      course: { select: { difficulty: true, estimatedHours: true } },
    },
  });

  if (!cert) notFound();

  return (
    <LmsCertificateView
      cert={{
        code: cert.code,
        recipientName: cert.recipientName,
        courseTitle: cert.courseTitle,
        courseId: cert.courseId,
        difficulty: cert.course.difficulty,
        estimatedHours: cert.course.estimatedHours,
        instructorName: cert.instructorName,
        issuedAt: cert.issuedAt.toISOString(),
      }}
    />
  );
}
