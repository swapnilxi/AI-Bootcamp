import { redirect } from "next/navigation";

export default async function LmsLearnRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { id } = await params;
  const { lesson } = await searchParams;
  redirect(lesson ? `/lms/course/${id}?lesson=${encodeURIComponent(lesson)}` : `/lms/course/${id}`);
}
