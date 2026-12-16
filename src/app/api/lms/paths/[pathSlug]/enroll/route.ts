import { recordLmsEvent } from "@/features/lms/server/analytics";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ pathSlug: string }>;
}

export async function POST(_req: Request, { params }: RouteParams) {
  try {
    const { pathSlug } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Please sign in to enroll in this path" }, { status: 401 });
    }

    const path = await prisma.learningPath.findFirst({
      where: { slug: pathSlug, status: "PUBLISHED" },
      select: { id: true },
    });
    if (!path) {
      return NextResponse.json({ error: "Learning path not found" }, { status: 404 });
    }

    const userId = session.user.id;
    await prisma.$transaction(async (tx) => {
      await tx.pathEnrollment.upsert({
        where: { userId_pathId: { userId, pathId: path.id } },
        create: { userId, pathId: path.id },
        update: { userId },
      });
      await tx.user.update({ where: { id: userId }, data: { activePathId: path.id } });
      await recordLmsEvent({ name: "enroll", userId, subjectId: path.id, properties: { kind: "path" } }, tx);
    });

    return NextResponse.json({ enrolled: true });
  } catch (error) {
    console.error("POST /api/lms/paths/[pathSlug]/enroll error:", error);
    return NextResponse.json({ error: "Failed to enroll in path" }, { status: 500 });
  }
}
