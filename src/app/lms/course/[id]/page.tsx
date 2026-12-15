import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { Lock } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { LmsCoursePlayer } from "@/features/lms";
import { getCoursePlayerData } from "@/features/lms/server";

export const dynamic = "force-dynamic";

export default async function LmsCourseWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { id } = await params;
  const { lesson } = await searchParams;
  const session = await getServerSession(authOptions);
  const result = await getCoursePlayerData(session, id, lesson);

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

  return <LmsCoursePlayer initialData={result.data} />;
}
