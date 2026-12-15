import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getCoursePlayerData } from "../portal";

interface RouteParams {
  params: Promise<{ courseId: string }>;
}

export async function GET(req: Request, { params }: RouteParams) {
  try {
    const { courseId } = await params;
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(req.url);
    const lessonId = searchParams.get("lesson");

    const result = await getCoursePlayerData(session, courseId, lessonId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json(result.data);
  } catch (error) {
    console.error("GET /api/lms/courses/[courseId]/player error:", error);
    return NextResponse.json({ error: "Failed to load course player" }, { status: 500 });
  }
}
