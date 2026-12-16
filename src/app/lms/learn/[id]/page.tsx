import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LmsLearnRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { id } = await params;
  const { lesson } = await searchParams;
  const course = await prisma.course.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: {
      slug: true,
      lessons: {
        where: { approvalStatus: "APPROVED" },
        orderBy: { order: "asc" },
        take: 1,
        select: { id: true },
      },
    },
  });
  if (!course) notFound();
  const targetLesson = lesson || course.lessons[0]?.id || "start";
  redirect(`/lms/courses/${course.slug}/learn/${encodeURIComponent(targetLesson)}`);
}
