import Link from "next/link";
import { getServerSession } from "next-auth/next";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  FolderGit2,
  GraduationCap,
  Layers,
  Target,
  Terminal,
} from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLearnerSnapshot } from "@/lib/learning/progress";
import {
  CompanyPill,
  DifficultyPill,
  MetaPill,
  PageHeader,
  ProgressBar,
  StatTile,
} from "@/components/learning/primitives";
import { Button } from "@/components/ui/Button";

export const metadata = {
  title: "LMS Hub | AI Bootcamp",
  description:
    "Your unified AI Bootcamp Learning Management System — courses, career paths, hands-on AI labs, practice drills, and production projects.",
};

export const dynamic = "force-dynamic";

const WORKSPACE_MODULES = [
  {
    href: "/paths",
    title: "Learning Paths",
    description: "Sequenced career tracks and Microsoft & Apple company simulations.",
    icon: Compass,
  },
  {
    href: "/courses",
    title: "Courses",
    description: "Structured modules, interactive AI lessons, and video walkthroughs.",
    icon: BookOpen,
  },
  {
    href: "/labs",
    title: "AI Labs",
    description: "Hands-on sandboxes for prompts, RAG pipelines, and agent loops.",
    icon: Cpu,
  },
  {
    href: "/practice",
    title: "Practice Engine",
    description: "Adaptive concept, coding, debugging, and architecture drills.",
    icon: Terminal,
  },
  {
    href: "/projects",
    title: "Projects",
    description: "5-stage production builds with architecture reviews and submissions.",
    icon: FolderGit2,
  },
  {
    href: "/bootcamp",
    title: "12-Week Bootcamp",
    description: "Cohort schedule, weekly milestones, and live engineering demos.",
    icon: GraduationCap,
  },
];

/** Unified LMS hub bringing together learner progress, courses, labs, and projects. */
export default async function LmsPage() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  const [snap, courses, labs, projects, enrollmentCount] =
    await Promise.all([
      getLearnerSnapshot(userId),
      prisma.course.findMany({
        where: { isPublished: true, approvalStatus: "APPROVED" },
        orderBy: { order: "asc" },
        take: 6,
        select: {
          id: true,
          title: true,
          description: true,
          difficulty: true,
          estimatedHours: true,
          kind: true,
          path: { select: { title: true, slug: true } },
          _count: { select: { lessons: true } },
        },
      }),
      prisma.lab.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { order: "asc" },
        take: 4,
        select: {
          id: true,
          slug: true,
          title: true,
          summary: true,
          kind: true,
          difficulty: true,
          estimatedMinutes: true,
        },
      }),
      prisma.project.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { order: "asc" },
        take: 4,
        select: {
          id: true,
          slug: true,
          title: true,
          summary: true,
          company: true,
          difficulty: true,
          estimatedHours: true,
        },
      }),
      userId
        ? prisma.enrollment.count({ where: { userId } })
        : Promise.resolve(0),
    ]);

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Learning Management System"
        title={snap.signedIn ? `Welcome back, ${snap.name ?? "Engineer"}` : "AI Bootcamp LMS"}
        lede="Everything in one workspace: your active track, courses, interactive labs, practice drills, and production projects."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button href="/courses" variant="primary" size="md">
              Browse Courses
            </Button>
            <Button href="/progress" variant="secondary" size="md">
              Skill Graph
            </Button>
          </div>
        }
      />

      {/* Learner Snapshot & Recommended Next Action */}
      <section className="space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-black-line bg-gradient-to-b from-[rgb(var(--card-glass-top-rgb-ch))] to-[rgb(var(--card-glass-bottom-rgb-ch))] p-6 sm:p-8 dark:border-cream/15">
          <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.55)_50%,transparent_90%)] pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-orange">
                <Target className="w-3.5 h-3.5" />
                <span>Recommended Next Step</span>
              </span>
              <h2 className="font-serif text-2xl text-text">{snap.nextAction.label}</h2>
              <p className="text-sm text-text-muted leading-relaxed">{snap.nextAction.reason}</p>
            </div>
            <Button href={snap.nextAction.href} variant="primary" size="md" className="shrink-0">
              <span>Continue</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="Enrolled Courses"
            value={snap.signedIn ? enrollmentCount : courses.length}
            hint={snap.signedIn ? "Active in your workspace" : "Published courses available"}
          />
          <StatTile
            label="Lessons Completed"
            value={snap.lessonsCompleted}
            hint={snap.signedIn ? "Across all enrolled courses" : "Sign in to track progress"}
          />
          <StatTile
            label="Skills Mastered"
            value={`${snap.mastered}/${snap.skills.length}`}
            hint="Verified via practice & labs"
          />
          <StatTile
            label="Practice Accuracy"
            value={`${snap.practiceAccuracy}%`}
            hint={snap.signedIn ? `${snap.xp} XP · ${snap.streakDays}d streak` : "Adaptive mastery score"}
          />
        </div>

        {snap.signedIn && snap.skills.length > 0 && (
          <ProgressBar
            value={(snap.mastered / snap.skills.length) * 100}
            label="Overall Skill Mastery"
          />
        )}
      </section>

      {/* LMS Workspace Launchpad */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-black-line pb-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-orange">Workspace</span>
            <h2 className="font-serif text-2xl sm:text-3xl text-text mt-1">Learning Modules</h2>
          </div>
          <span className="text-xs text-text-muted hidden sm:inline">
            6 integrated surfaces
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKSPACE_MODULES.map((mod) => {
            const IconComponent = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="editorial-card glow-tl group flex items-start gap-4 p-5 transition-colors hover:border-orange/45"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange/30 bg-orange/10 text-orange">
                  <IconComponent className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-semibold tracking-tight text-text group-hover:text-orange transition-colors">
                      {mod.title}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-text-muted group-hover:text-orange group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs leading-relaxed text-text-muted">{mod.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Courses Catalogue Preview */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-black-line pb-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-orange">Curriculum</span>
            <h2 className="font-serif text-2xl sm:text-3xl text-text mt-1">Featured Courses</h2>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-orange hover:underline"
          >
            <span>View all courses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/courses/${course.id}`}
              className="card-premium glow-tl group flex flex-col gap-4 p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <DifficultyPill level={course.difficulty} />
                <MetaPill>{course.estimatedHours}h</MetaPill>
                <MetaPill>
                  <Layers className="w-3 h-3" />
                  <span>{course._count.lessons} lessons</span>
                </MetaPill>
              </div>
              <div className="space-y-2">
                <h3 className="font-heading text-lg font-semibold tracking-tight leading-snug text-gold-metal group-hover:text-orange transition-colors">
                  {course.title}
                </h3>
                <p className="text-sm text-text-muted line-clamp-2 leading-relaxed">
                  {course.description}
                </p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-3 border-t border-black-line dark:border-white/[0.06] text-xs text-text-muted">
                <span>{course.path?.title ?? course.kind}</span>
                <span className="font-semibold text-text group-hover:text-orange transition-colors">
                  Open →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Labs & Projects Split */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-black-line pb-3">
            <h2 className="font-serif text-2xl text-text">AI Labs</h2>
            <Link href="/labs" className="text-xs font-semibold uppercase tracking-wider text-orange hover:underline">
              All labs →
            </Link>
          </div>
          <div className="space-y-3">
            {labs.map((lab) => (
              <Link
                key={lab.id}
                href={`/labs/${lab.slug}`}
                className="editorial-card glow-tl flex items-center justify-between gap-4 p-4 hover:border-orange/40 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <DifficultyPill level={lab.difficulty} />
                    <MetaPill>{lab.estimatedMinutes}m</MetaPill>
                  </div>
                  <h3 className="font-heading text-base font-semibold text-text truncate">
                    {lab.title}
                  </h3>
                  <p className="text-xs text-text-muted line-clamp-1">{lab.summary}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-baseline justify-between border-b border-black-line pb-3">
            <h2 className="font-serif text-2xl text-text">Production Projects</h2>
            <Link href="/projects" className="text-xs font-semibold uppercase tracking-wider text-orange hover:underline">
              All projects →
            </Link>
          </div>
          <div className="space-y-3">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="editorial-card glow-tl flex items-center justify-between gap-4 p-4 hover:border-orange/40 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {project.company && <CompanyPill company={project.company} />}
                    <DifficultyPill level={project.difficulty} />
                    <MetaPill>{project.estimatedHours}h</MetaPill>
                  </div>
                  <h3 className="font-heading text-base font-semibold text-text truncate">
                    {project.title}
                  </h3>
                  <p className="text-xs text-text-muted line-clamp-1">{project.summary}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-text-muted shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
