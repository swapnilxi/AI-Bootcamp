import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getLmsPortalData } from "../portal";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const portal = await getLmsPortalData(session);
    return NextResponse.json(portal);
  } catch (error) {
    console.error("GET /api/lms/portal error:", error);
    return NextResponse.json({ error: "Failed to load LMS portal" }, { status: 500 });
  }
}
