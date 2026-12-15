import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { resolveCourseAndAccess } from "../access";
import { getCourseAnalyticsData } from "../portal";

interface CourseParams {
  params: Promise<{ courseId: string }>;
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
    if (!resolved.data.access.canManage) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const analytics = await getCourseAnalyticsData(resolved.data.course.id);
    return NextResponse.json({ analytics });
  } catch (error) {
    console.error("GET course analytics error:", error);
    return NextResponse.json({ error: "Failed to load analytics" }, { status: 500 });
  }
}
