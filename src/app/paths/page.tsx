import { prisma } from "@/lib/prisma";
import { PathCatalog } from "./PathCatalog";
import { PathsOverview } from "./PathsOverview";
import { SimulationPreview } from "./SimulationPreview";

export const metadata = {
  title: "AI Career Paths | AI Bootcamp",
  description:
    "Compare AI learning paths by experience level, duration, and outcome. Explore courses, projects, milestones, and company simulations.",
  other: { "page-type": "software", "site-kind": "software" },
};

export const revalidate = 3600;

/** Learning paths: the spine of the product. A learner picks one and everything else sequences against it. */
export default async function PathsPage() {
  const paths = await prisma.learningPath.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { order: "asc" },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      outcome: true,
      difficulty: true,
      estimatedWeeks: true,
      milestones: {
        orderBy: { order: "asc" },
        select: { id: true, title: true, summary: true },
      },
      _count: {
        select: {
          courses: { where: { isPublished: true } },
          projects: { where: { status: "PUBLISHED" } },
        },
      },
    },
  });

  return (
    <div data-no-reveal className="wrap mx-auto w-full max-w-7xl space-y-8 px-4 pb-14 pt-7 sm:space-y-10 sm:px-6 sm:pb-20 sm:pt-10 lg:px-8">
      <PathsOverview paths={paths} />
      <PathCatalog paths={paths} />
      <SimulationPreview />
    </div>
  );
}
