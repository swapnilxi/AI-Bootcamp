import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { Lock } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { LmsCreatorStudio } from "@/features/lms/components/LmsCreatorStudio";
import { getCoursePlayerData } from "@/features/lms/server/portal";

export const dynamic = "force-dynamic";

export default async function LmsStudioCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/lms/studio/${courseId}`);
  }

  const result = await getCoursePlayerData(session, courseId);
  if (!result.ok) {
    if (result.status === 404) notFound();
    return (
      <div className="mx-auto my-20 max-w-md rounded-2xl border border-white/[0.08] bg-[#141210] p-8 text-center space-y-4">
        <Lock className="mx-auto h-8 w-8 text-orange" />
        <h1 className="font-serif text-2xl text-cream">Access Denied</h1>
        <p className="text-sm text-text-muted">{result.error}</p>
        <Link
          href="/lms"
          className="inline-block rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
        >
          Back to LMS Portal
        </Link>
      </div>
    );
  }

  if (!result.data.course.canManage) {
    return (
      <div className="mx-auto my-20 max-w-md rounded-2xl border border-white/[0.08] bg-[#141210] p-8 text-center space-y-4">
        <Lock className="mx-auto h-8 w-8 text-orange" />
        <h1 className="font-serif text-2xl text-cream">Creator Access Required</h1>
        <p className="text-sm text-text-muted">
          Only this course&apos;s instructor or an administrator can access the Creator Studio.
        </p>
        <Link
          href={`/lms/courses/${courseId}`}
          className="inline-block rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
        >
          View Course
        </Link>
      </div>
    );
  }

  return <LmsCreatorStudio initialData={result.data} />;
}
