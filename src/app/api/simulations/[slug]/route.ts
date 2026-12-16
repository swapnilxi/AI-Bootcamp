import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { findSimulation } from "@/features/lms/server/simulations";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getServerSession(authOptions);
  const simulation = await findSimulation(slug, session?.user?.id);
  return Response.json(simulation ? { simulation, signedIn: !!session?.user?.id } : { error: "Simulation not found" }, { status: simulation ? 200 : 404 });
}
