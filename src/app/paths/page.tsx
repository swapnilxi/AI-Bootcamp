import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader, DifficultyPill, MetaPill, CompanyPill, EmptyState } from "@/components/learning/primitives";
import { AppleIcon, MicrosoftIcon } from "@/components/ui/CompanyIcons";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { InstructorAddCard } from "@/components/learning/InstructorAddCard";

export const metadata = {
  title: "AI Career Paths | AI Bootcamp",
  description:
    "Structured AI learning paths — Company Simulation, AI Engineer, Generative AI Specialist and AI Agent Engineer. Each is a sequenced journey, not a pile of courses.",
};

export const revalidate = 3600;

/** Learning paths: the spine of the product. A learner picks one and everything else sequences against it. */
export default async function PathsPage() {
  const paths = await prisma.learningPath.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { order: "asc" },
    include: {
      milestones: { orderBy: { order: "asc" } },
      _count: { select: { courses: true, projects: true } },
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <PageHeader
        eyebrow="Curriculum Tracks"
        title="Pick the journey, not the course"
        lede="Each path sequences courses, labs, practice and projects into one route with a stated outcome. You always know what comes next and why."
        actions={
          <div className="flex items-center gap-3">
            <Button href="/paths/company-simulation" variant="primary" size="md">
              Company Simulation
            </Button>
            <Button href="/bootcamp" variant="secondary" size="md">
              12-week bootcamp
            </Button>
          </div>
        }
      />

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION 1: Company Simulation                                 */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-black-line pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-orange">Section 1</span>
            <h2 className="font-serif text-3xl text-text mt-1">Company Simulation</h2>
          </div>
          <p className="text-sm text-text-muted max-w-xl">
            Real-world engineering scenarios modeled on top tech companies. Experience their toolchains, system design patterns, and reliability constraints.
          </p>
        </div>

        {/* Calm luxury editorial banner card (no jittery 3D tilt or erratic animation) */}
        <article className="relative overflow-hidden rounded-3xl border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-7 sm:p-9 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.85)] hover:border-orange/40 transition-colors duration-300">
          {/* Subtle top hairline ambient amber glint */}
          <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)] pointer-events-none" />
          {/* Ambient soft glow */}
          <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-orange/[0.04] blur-3xl pointer-events-none" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CompanyPill company="Microsoft" />
                <CompanyPill company="Apple" />
                <MetaPill>4 Production Scenarios</MetaPill>
                <MetaPill className="!border-orange/30 !bg-orange/10 !text-orange">Shared Entity</MetaPill>
              </div>

              <div>
                <h3 className="font-serif text-2xl sm:text-3xl text-text font-normal leading-tight">
                  Company Simulation Track
                </h3>
                <p className="text-sm font-medium text-orange/90 mt-1">
                  Step into engineering teams at Microsoft &amp; Apple
                </p>
              </div>

              <p className="text-sm leading-relaxed text-text-muted max-w-3xl">
                Experience production AI engineering as it happens inside Microsoft and Apple. Build enterprise Copilot task orchestrators, Azure AI Search hybrid RAG pipelines, on-device Apple Intelligence semantic parsers, and visionOS spatial multimodal agents.
              </p>

              <div className="grid gap-3 sm:grid-cols-2 max-w-2xl pt-1">
                <div className="rounded-xl border border-white/[0.08] bg-[#141210] p-4 text-xs text-text-muted hover:border-blue-500/40 hover:bg-blue-500/[0.02] transition-colors">
                  <div className="font-semibold flex items-center gap-2 mb-1.5 text-sm text-blue-700 dark:text-blue-200">
                    <MicrosoftIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Microsoft AI</span>
                  </div>
                  <p className="leading-relaxed text-text-muted">
                    Enterprise Copilot &amp; Azure Hybrid Search RAG with Semantic Kernel
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#141210] p-4 text-xs text-text-muted hover:border-sky-400/40 hover:bg-sky-500/[0.02] transition-colors">
                  <div className="font-semibold flex items-center gap-2 mb-1.5 text-sm text-sky-700 dark:text-sky-200">
                    <AppleIcon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span>Apple Intelligence</span>
                  </div>
                  <p className="leading-relaxed text-text-muted">
                    On-device App Intents semantic parser &amp; visionOS Spatial CoreML
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:w-72 shrink-0 flex flex-col justify-center items-start lg:items-end gap-4 border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-6 lg:pt-0 lg:pl-8">
              <div className="text-left lg:text-right">
                <p className="text-xs uppercase tracking-wider text-text-muted">Curriculum Shape</p>
                <p className="font-serif text-2xl text-text mt-1">4 Projects</p>
                <p className="text-xs text-text-muted mt-0.5">Beginner · Intermediate · Advanced</p>
              </div>

              <Link
                href="/paths/company-simulation"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_24px_-8px_rgba(249,115,22,0.45)] hover:shadow-[0_12px_28px_-6px_rgba(249,115,22,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer w-full sm:w-auto text-center"
              >
                <span>Explore Simulation</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </article>
      </section>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* SECTION 2: Learning paths                                     */}
      {/* ───────────────────────────────────────────────────────────── */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-black-line pb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-cream">Section 2</span>
            <h2 className="font-serif text-3xl text-text mt-1">Learning Paths</h2>
          </div>
          <p className="text-sm text-text-muted max-w-xl">
            Structured career tracks that sequence courses, practice, labs and projects into one route with a verified outcome.
          </p>
        </div>

        {paths.length === 0 ? (
          <EmptyState
            icon={<Icon name="path" size={28} />}
            title="No paths published yet"
            body="The curriculum has not been seeded. Run the database seed to load the AI Engineer, Generative AI and Agent Engineer paths."
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Instructor-only: Add New Path card */}
            <InstructorAddCard
              type="path"
              label="Add New Path"
              sublabel="Create a learning path for students"
            />
            {paths.map((path) => (
              <article key={path.id} className="card-premium glow-tl flex flex-col gap-5 p-7">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <DifficultyPill level={path.difficulty} />
                    <MetaPill>{path.estimatedWeeks} weeks</MetaPill>
                  </div>
                  <h3 className="font-serif text-2xl text-text leading-snug">{path.title}</h3>
                  <p className="text-sm font-medium text-text-muted">{path.tagline}</p>
                  <p className="text-sm leading-relaxed text-text-muted">{path.description}</p>
                </div>

                <div className="rounded-2xl border border-cream/15 bg-cream/5 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">You finish able to</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-text">{path.outcome}</p>
                </div>

                <ol className="space-y-2.5">
                  {path.milestones.map((m, i) => (
                    <li key={m.id} className="flex gap-3 text-sm">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-cream/25 text-[10px] font-semibold text-cream">
                        {i + 1}
                      </span>
                      <span className="text-text-muted">
                        <span className="text-text">{m.title}</span> — {m.summary}
                      </span>
                    </li>
                  ))}
                </ol>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                  <span className="text-xs text-text-muted">
                    {path._count.courses} courses · {path._count.projects} projects
                  </span>
                  <Link
                    href={`/paths/${path.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cream/30 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream transition-colors hover:bg-cream/10"
                  >
                    Explore
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
