import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveCourseAndAccess } from "../access";
import { reviewCreateSchema } from "../../schemas/lms";

interface CourseParams {
  params: Promise<{ courseId: string }>;
}

export async function GET(_req: Request, { params }: CourseParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    const reviews = await prisma.courseReview.findMany({
      where: { courseId: resolved.data.course.id },
      orderBy: { createdAt: "desc" },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });

    const count = reviews.length;
    const ratingAvg =
      count > 0 ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;

    return NextResponse.json({
      ratingAvg,
      reviewCount: count,
      reviews: reviews.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user.name,
        userAvatar: r.user.avatarUrl,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET course reviews error:", error);
    return NextResponse.json({ error: "Failed to load reviews" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: CourseParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Please sign in to leave a review" }, { status: 401 });
    }

    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    if (!resolved.data.access.isEnrolled && !resolved.data.access.canManage) {
      return NextResponse.json(
        { error: "Enroll in this course before submitting a review" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const review = await prisma.courseReview.upsert({
      where: {
        userId_courseId: { userId: session.user.id, courseId: resolved.data.course.id },
      },
      update: {
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        comment: parsed.data.comment,
      },
      create: {
        courseId: resolved.data.course.id,
        userId: session.user.id,
        rating: parsed.data.rating,
        title: parsed.data.title ?? null,
        comment: parsed.data.comment,
      },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });

    return NextResponse.json({
      review: {
        id: review.id,
        userId: review.userId,
        userName: review.user.name,
        userAvatar: review.user.avatarUrl,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        createdAt: review.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("POST course review error:", error);
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
