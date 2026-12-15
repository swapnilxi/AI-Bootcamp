import { redirect } from "next/navigation";

export default async function LmsCoursesRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/lms/course/${id}`);
}
