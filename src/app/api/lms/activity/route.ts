import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordLearningDay } from "@/features/lms/server/learning-day";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return new Response(null, { status: 401 });

  // Count each half-minute at most once, even if the learner opens multiple tabs.
  const startedAt = new Date(Math.floor(Date.now() / 30_000) * 30_000);
  const key = { userId: session.user.id, startedAt };
  await prisma.lmsLearningInterval.upsert({ where: { userId_startedAt: key }, create: key, update: {} });
  await recordLearningDay(session.user.id);
  return new Response(null, { status: 204 });
}
