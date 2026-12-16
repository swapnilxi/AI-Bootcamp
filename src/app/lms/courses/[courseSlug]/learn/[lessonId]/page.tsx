import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { Lock } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { getLmsPathData } from "@/features/lms/server/paths";
import { lmsLinks } from "@/features/lms/links";
import { LazyCoursePlayer } from "@/features/lms/components/LazyCoursePlayer";
import { getCoursePlayerData } from "@/features/lms/server/portal";

export const dynamic = "force-dynamic";

export default async function LmsCourseLearnLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseSlug: string; lessonId: string }>;
  searchParams: Promise<{ path?: string }>;
}) {
  const { courseSlug, lessonId } = await params;
  const { path: pathParam } = await searchParams;
  const session = await getServerSession(authOptions);
  const requestedLesson = lessonId === "start" ? undefined : lessonId;
  const result = await getCoursePlayerData(session, courseSlug, requestedLesson);

  if (!result.ok) {
    if (result.status === 404) notFound();
    return (
      <div className="mx-auto my-20 max-w-md rounded-2xl border border-white/[0.08] bg-[#141210] p-8 text-center space-y-4">
        <Lock className="mx-auto h-8 w-8 text-orange" />
        <h1 className="font-serif text-2xl text-cream">Course Unavailable</h1>
        <p className="text-sm text-text-muted">{result.error}</p>
        <Link
          href="/courses"
          className="inline-block rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
        >
          Back to Courses
        </Link>
      </div>
    );
  }

  let pathContext: { slug: string; title: string } | null = null;
  if (pathParam) {
    const pathData = await getLmsPathData(session, pathParam);
    const item = pathData?.courses.find((course) => course.id === result.data.course.id);
    if (pathData && item) {
      if (!item.isUnlocked) redirect(lmsLinks.path(pathParam));
      pathContext = pathData.path;
    }
  }

  return <LazyCoursePlayer initialData={result.data} pathContext={pathContext} />;
}
