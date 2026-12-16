import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function LmsLegacyCourseRedirectPage({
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
    select: { slug: true },
  });
  if (!course) notFound();
  if (lesson) {
    redirect(`/lms/courses/${course.slug}/learn/${encodeURIComponent(lesson)}`);
  }
  redirect(`/lms/courses/${course.slug}`);
}
