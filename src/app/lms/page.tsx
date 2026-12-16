import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { LmsPortalShell } from "@/features/lms/components/LmsPortalShell";
import { getLmsPortalData } from "@/features/lms/server/portal";

export const metadata = {
  title: "LMS Portal | AI Bootcamp",
  description:
    "Your unified AI Bootcamp Learning Management System — enrolled courses, split-pane course player, Q&A, notes, quizzes, and certificates.",
};

export const dynamic = "force-dynamic";

export default async function LmsPage() {
  const session = await getServerSession(authOptions);
  const initialData = await getLmsPortalData(session);
  return <LmsPortalShell initialData={initialData} />;
}
