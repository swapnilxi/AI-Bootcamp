import { notFound } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getLmsPathData } from "@/features/lms/server/paths";
import { LmsPathWorkspace } from "@/features/lms/components/LmsPathWorkspace";

export const dynamic = "force-dynamic";

export default async function LmsPathPage({
  params,
}: {
  params: Promise<{ pathSlug: string }>;
}) {
  const { pathSlug } = await params;
  const session = await getServerSession(authOptions);
  const data = await getLmsPathData(session, pathSlug);
  if (!data) notFound();

  return <LmsPathWorkspace initialData={data} />;
}
