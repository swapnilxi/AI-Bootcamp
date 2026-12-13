import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Production healthcheck endpoint for Vercel deployment and uptime monitoring.
 */
export async function GET() {
  const startTime = Date.now();
  let dbStatus = "healthy";
  let dbLatencyMs = 0;

  try {
    const dbStart = Date.now();
    // Lightweight count query to verify DB connection
    await prisma.user.count();
    dbLatencyMs = Date.now() - dbStart;
  } catch (err) {
    dbStatus = `unhealthy: ${err instanceof Error ? err.message : "connection failed"}`;
  }

  const responseTimeMs = Date.now() - startTime;
  const isHealthy = dbStatus === "healthy";

  return NextResponse.json(
    {
      status: isHealthy ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
      region: process.env.VERCEL_REGION || "local",
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      responseTimeMs,
    },
    { status: isHealthy ? 200 : 503 }
  );
}
