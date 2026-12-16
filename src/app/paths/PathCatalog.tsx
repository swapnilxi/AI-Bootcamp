import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown, Clock3, Compass, FolderGit2 } from "lucide-react";
import { DifficultyPill, EmptyState, MetaPill } from "@/components/learning/primitives";
import { InstructorAddCard } from "@/components/learning/InstructorAddCard";

export interface PathItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  outcome: string;
  difficulty: string;
  estimatedWeeks: number;
  milestones: { id: string; title: string; summary: string }[];
  _count: { courses: number; projects: number };
}

function PathCard({ path }: { path: PathItem }) {
  const { courses, projects } = path._count;
  return (
    <article className="editorial-card glow-tl flex min-w-0 flex-col gap-5 rounded-3xl border border-black-line px-5 py-6 sm:px-6 md:min-h-[20rem]">
      <div className="flex flex-wrap items-center gap-2">
        <DifficultyPill level={path.difficulty} />
        <MetaPill icon={<Clock3 className="h-3.5 w-3.5" aria-hidden="true" />}>
          {path.estimatedWeeks} {path.estimatedWeeks === 1 ? "week" : "weeks"}
        </MetaPill>
      </div>

      <div className="space-y-2">
        <h3 className="font-serif text-3xl leading-none text-cream">{path.title}</h3>
        <p className="text-sm leading-relaxed text-cream">{path.outcome || path.description}</p>
      </div>

      <div className="mt-auto space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-black-line pt-4 text-xs text-text-muted">
          {courses > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 shrink-0 text-orange" aria-hidden="true" />
              {courses} {courses === 1 ? "course" : "courses"}
            </span>
          )}
          {projects > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <FolderGit2 className="h-4 w-4 shrink-0 text-orange" aria-hidden="true" />
              {projects} {projects === 1 ? "project" : "projects"}
            </span>
          )}
          {!courses && !projects && <span>Curriculum outline</span>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <details className="group flex-1 open:basis-full">
            <summary
              aria-label={path.milestones.length ? `${path.milestones.length} milestones for ${path.title}` : `Path details for ${path.title}`}
              className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl text-sm font-medium text-text-muted transition-colors hover:text-cream focus-visible:outline focus-visible:outline-orange [&::-webkit-details-marker]:hidden">
              {path.milestones.length ? `${path.milestones.length} milestones` : "Path details"}
              <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="space-y-4 pb-2 pt-1 text-sm leading-relaxed text-text-muted">
              {path.description && path.description !== path.outcome && <p>{path.description}</p>}
              {path.milestones.length > 0 && (
                <ol className="ml-4 list-decimal space-y-2 marker:text-text-muted">
                  {path.milestones.map((milestone) => (
                    <li key={milestone.id} className="pl-1">
                      <p className="font-medium text-cream">{milestone.title}</p>
                      <p>{milestone.summary}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </details>
          <Link
            href={`/lms/paths/${path.slug}`}
            aria-label={`View ${path.title} path`}
            className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-cream/20 bg-cream/[0.02] px-4 text-xs font-semibold uppercase tracking-wider text-cream transition-colors hover:border-orange/50 hover:bg-cream/10 focus-visible:outline focus-visible:outline-orange"
          >
            View path
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function PathCatalog({ paths }: { paths: PathItem[] }) {
  return (
    <section id="learning-paths" aria-labelledby="learning-paths-title" className="scroll-mt-28 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-black-line pb-3">
        <h2 id="learning-paths-title" className="font-serif text-3xl text-cream sm:text-4xl">Learning paths</h2>
        <Link
          href="/bootcamp"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-text-muted hover:text-cream focus-visible:outline focus-visible:outline-orange"
        >
          Explore the 12-week bootcamp
          <ArrowRight className="h-4 w-4 text-orange" aria-hidden="true" />
        </Link>
      </div>
      {paths.length ? (
        <ul className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
          {paths.map((path) => <li key={path.id} className="min-w-0"><PathCard path={path} /></li>)}
        </ul>
      ) : (
        <EmptyState
          icon={<Compass className="h-6 w-6" aria-hidden="true" />}
          title="No learning paths are published yet"
          body="You can still browse the company simulations or explore the bootcamp."
        />
      )}
      <div className="max-w-sm empty:hidden">
        <InstructorAddCard type="path" label="Add new path" sublabel="Create a learning path for students" />
      </div>
    </section>
  );
}
