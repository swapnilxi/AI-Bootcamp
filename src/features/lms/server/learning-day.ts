import "server-only";
import { prisma } from "@/lib/prisma";

export async function recordLearningDay(userId: string, now = new Date()) {
  const day = new Date(now.toISOString().slice(0, 10));
  const yesterday = new Date(day.getTime() - 86_400_000);
  await prisma.user.updateMany({
    where: { id: userId, OR: [{ lastActiveOn: null }, { lastActiveOn: { lt: yesterday } }] },
    data: { streakDays: 1, lastActiveOn: now },
  });
  await prisma.user.updateMany({
    where: { id: userId, lastActiveOn: { gte: yesterday, lt: day } },
    data: { streakDays: { increment: 1 }, lastActiveOn: now },
  });
}

export function currentStreak(streakDays: number, lastActiveOn: Date | null) {
  const today = new Date(new Date().toISOString().slice(0, 10));
  return lastActiveOn && lastActiveOn.getTime() >= today.getTime() - 86_400_000 ? streakDays : 0;
}
