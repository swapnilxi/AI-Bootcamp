import { notFound } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { ArrowLeft, Sparkles } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isInstructorRole } from "@/lib/roles";
import { PageHeader, DifficultyPill, MetaPill, CompanyPill } from "@/components/learning/primitives";
import { ModuleStepper, ModulePager } from "./ModuleStepper";
import { STAGES, PROJECT_MODULES, moduleHref, type Task } from "./modules";
import { AddModuleButton } from "@/components/projects/AddModuleButton";
import { CustomModulesGrid } from "@/components/projects/CustomModulesGrid";
import { SimulationDetailControl } from "@/components/learning/SimulationDetailControl";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await prisma.project.findUnique({ where: { slug }, select: { title: true, summary: true } });
  if (!project) return { title: "Project not found | AI Bootcamp" };
  return { title: `${project.title} | AI Bootcamp`, description: project.summary };
}

/** The full project brief, staged the way the work actually proceeds. */
export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await prisma.project.findUnique({
    where: { slug },
    include: { path: { select: { slug: true, title: true } } },
  });

  if (!project) notFound();

  const session = await getServerSession(authOptions);
  const isInstructor = isInstructorRole(session?.user?.role);

  const customModules = await prisma.projectModule.findMany({
    where: { projectId: project.id },
    orderBy: { order: "asc" },
    select: { id: true, slug: true, title: true, description: true },
  });

  const tasks = project.tasks as unknown as Task[];
  const requirements = project.requirements as string[];
  const techStack = project.techStack as string[];
  const isSimulation = !!project.company;

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Top back navigation */}
      <div className="flex items-center justify-between -mb-6">
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-gold transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          <span>All Projects</span>
        </Link>
        {project.path && (
          <Link
            href={`/paths/${project.path.slug}`}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-gold transition-colors"
          >
            <span>Part of</span>
            <span className="font-medium text-text">{project.path.title}</span>
            <span>path →</span>
          </Link>
        )}
      </div>

      <PageHeader
        eyebrow={
          isSimulation
            ? `Company Simulation · ${project.company}`
            : project.isCapstone
            ? "Capstone project"
            : "Project"
        }
        title={project.title}
        lede={project.summary}
      />

      <div className="flex flex-wrap items-center gap-2">
        {project.company && <CompanyPill company={project.company} />}
        <DifficultyPill level={project.difficulty} />
        <MetaPill>{project.estimatedHours} hours</MetaPill>
        {isSimulation && (
          <MetaPill className="!border-orange/30 !bg-orange/10 !text-orange">
            Company Simulation
          </MetaPill>
        )}
        {project.path && (
          <Link href={`/paths/${project.path.slug}`}>
            <MetaPill className="hover:border-gold/40 hover:text-gold transition-colors">
              {project.path.title} path
            </MetaPill>
          </Link>
        )}
      </div>

      {/* If this is a Company Simulation project, render interactive company picker and task state */}
      {isSimulation && <SimulationDetailControl projectSlug={slug} />}

      <ModuleStepper projectSlug={slug} activeSlug="" customModules={customModules} />

      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl text-text">Project modules</h2>
          {isInstructor && (
            <div className="flex items-center gap-2">
              <Link
                href={`/dashboard/lessons/generate?mode=project&project=${slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-cream/25 bg-cream/[0.08] px-4 py-2 text-xs font-semibold text-cream transition-colors hover:bg-cream/15"
              >
                <Sparkles className="h-3.5 w-3.5" /> Generate lesson
              </Link>
              <AddModuleButton projectSlug={slug} />
            </div>
          )}
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROJECT_MODULES.map((module, idx) => (
            <li key={module.slug || "overview"}>
              <Link
                href={moduleHref(slug, module.slug)}
                className={`editorial-card glow-tl block h-full space-y-2 rounded-2xl p-5 transition-colors ${
                  idx === 0 ? "border-gold/30" : ""
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  Module {idx + 1}
                </span>
                <p className="font-serif text-lg text-text">{module.title}</p>
                <p className="text-xs text-text-muted">{module.description}</p>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Custom Modules authored by instructors */}
      <CustomModulesGrid
        projectSlug={slug}
        initialModules={customModules}
        startIndex={PROJECT_MODULES.length + 1}
        isInstructor={isInstructor}
      />

      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-text">Problem statement</h2>
        <div className="editorial-card glow-l rounded-3xl p-7 sm:p-9 space-y-4">
          <p className="text-sm leading-relaxed text-text">{project.problemStatement}</p>
          <div className="border-t border-black-line pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Business context</h3>
            <p className="text-sm leading-relaxed text-text-muted">{project.businessContext}</p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-text">System architecture</h2>
        <div className="editorial-card glow-l rounded-3xl p-7 sm:p-9 space-y-4">
          <p className="text-sm leading-relaxed text-text font-mono text-xs">{project.architecture}</p>
          <div className="border-t border-black-line pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">Tech stack</h3>
            <div className="flex flex-wrap gap-2">
              {techStack.map((tech) => (
                <MetaPill key={tech}>{tech}</MetaPill>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl text-text">What you will build</h2>
        <div className="space-y-3">
          {STAGES.map((stage) => {
            const stageTasks = tasks.filter((t) => t.stage === stage);
            if (stageTasks.length === 0) return null;
            return (
              <div key={stage} className="editorial-card glow-tl rounded-2xl p-6 space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">{stage}</span>
                <ul className="space-y-2">
                  {stageTasks.map((t, idx) => (
                    <li key={idx} className="text-sm">
                      <span className="font-medium text-text">{t.title}</span>
                      <p className="text-xs text-text-muted mt-0.5">{t.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <div className="flex items-center justify-between border-t border-black-line pt-6">
        <Link
          href="/projects"
          className="text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-gold"
        >
          ← Back to projects
        </Link>
        <Link
          href={moduleHref(slug, PROJECT_MODULES[0].slug)}
          className="rounded-full bg-orange px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-md shadow-orange/20 hover:bg-orange-hover"
        >
          Start Module 1 →
        </Link>
      </div>
    </div>
  );
}
