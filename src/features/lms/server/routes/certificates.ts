import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureCourseCertificate, resolveCourseAndAccess } from "../access";

interface CourseParams {
  params: Promise<{ courseId: string }>;
}

interface CodeParams {
  params: Promise<{ code: string }>;
}

export async function GET(_req: Request, { params }: CourseParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const resolved = await resolveCourseAndAccess(session, courseId);
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status });
    }

    const cert = await ensureCourseCertificate(session.user.id, resolved.data.course.id);
    if (!cert) {
      return NextResponse.json(
        { error: "Complete all approved lessons in this course to earn your certificate." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      certificate: {
        id: cert.id,
        code: cert.code,
        courseId: cert.courseId,
        courseTitle: cert.courseTitle,
        recipientName: cert.recipientName,
        instructorName: cert.instructorName,
        issuedAt: cert.issuedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("GET course certificate error:", error);
    return NextResponse.json({ error: "Failed to check certificate" }, { status: 500 });
  }
}

export async function POST(req: Request, ctx: CourseParams) {
  return GET(req, ctx);
}

export async function verifyCertificateHandler(_req: Request, { params }: CodeParams) {
  try {
    const { code } = await params;
    const cert = await prisma.certificate.findUnique({
      where: { code },
      include: {
        course: { select: { slug: true, difficulty: true, estimatedHours: true } },
      },
    });

    if (!cert) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }

    return NextResponse.json({
      certificate: {
        id: cert.id,
        code: cert.code,
        courseId: cert.courseId,
        courseSlug: cert.course.slug,
        courseTitle: cert.courseTitle,
        difficulty: cert.course.difficulty,
        estimatedHours: cert.course.estimatedHours,
        recipientName: cert.recipientName,
        instructorName: cert.instructorName,
        issuedAt: cert.issuedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Verify certificate error:", error);
    return NextResponse.json({ error: "Failed to verify certificate" }, { status: 500 });
  }
}
