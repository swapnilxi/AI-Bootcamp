import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getServerSession } from "next-auth/next";
import { ArrowLeft, ArrowRight, Code2, Database, ExternalLink, FolderGit2, Sparkles } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isInstructorRole } from "@/lib/roles";
import { DifficultyPill, MetaPill } from "@/components/learning/primitives";
import { lmsLinks } from "@/features/lms/links";
import { getLmsPathData } from "@/features/lms/server/paths";
import { projectWorkFields, summarizeWork } from "@/features/lms/server/work";
import { projectChecklist } from "@/features/lms/work";
import { WorkSubmission } from "@/features/lms/components/WorkSubmission";
import { panel, secondary } from "@/features/lms/components/workspaceStyles";
import { StageEditor } from "@/components/projects/StageEditor";
import { AddModuleButton } from "@/components/projects/AddModuleButton";
import { DeleteModuleButton } from "@/components/projects/DeleteModuleButton";
import { EditModuleButton } from "@/components/projects/EditModuleButton";
import { loadOrCreateModuleLesson } from "@/lib/projects/moduleLesson";
import { parseInteractivity, type LessonVariants } from "@/lib/lessons/shared";
import { LessonViewer, LmsWorkspaceShell, type LmsSidebarSection } from "@/features/lms";
import { getModule, PROJECT_MODULES, STAGES, type Task } from "@/app/projects/[slug]/modules";

export const dynamic = "force-dynamic";

export default async function LmsProjectWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ module?: string; path?: string }>;
}) {
  const { slug } = await params;
  const { module: requestedModule, path: pathSlug } = await searchParams;
  const activeSlug = requestedModule ?? "";

  const project = await prisma.project.findUnique({
    where: { slug },
    include: { path: { select: { slug: true, title: true } } },
  });
  if (!project || project.status !== "PUBLISHED") notFound();
  if (project.company) redirect(lmsLinks.simulation(slug));

  const session = await getServerSession(authOptions);
  const isInstructor = isInstructorRole(session?.user?.role);
  const linkedPath = pathSlug && project.path?.slug === pathSlug ? await getLmsPathData(session, pathSlug) : null;
  if (linkedPath?.projects.find((item) => item.id === project.id)?.isUnlocked === false) redirect(lmsLinks.path(linkedPath.path.slug));
  const lmsProjectHref = (slug: string, moduleSlug?: string) => lmsLinks.project(slug, moduleSlug, linkedPath?.path.slug);
  const userId = session?.user?.id;
  const work = summarizeWork(userId ? await prisma.projectSubmission.findUnique({ where: { userId_projectId: { userId, projectId: project.id } }, select: projectWorkFields }) : null);
  const checklist = projectChecklist(project.requirements);
  const stageIndex = STAGES.findIndex((stage) => stage === work?.stage);

  const customModules = await prisma.projectModule.findMany({
    where: { projectId: project.id },
    orderBy: { order: "asc" },
  });

  const tasks = project.tasks as unknown as Task[];
  const requirements = project.requirements as string[];
  const techStack = project.techStack as string[];

  const builtInModule = getModule(activeSlug);
  const customModule = !builtInModule ? customModules.find((m) => m.slug === activeSlug) : undefined;
  if (!builtInModule && !customModule && activeSlug !== "submission") notFound();

  const sections: LmsSidebarSection[] = [
    {
      id: "build-stages",
      title: "Project brief and milestones",
      items: PROJECT_MODULES.map((m, idx) => ({
        id: m.slug || "overview",
        label: idx === 0 ? "Overview & Files" : `${idx}. ${m.title}`,
        sublabel: m.shortTitle,
        href: lmsProjectHref(slug, m.slug),
        completed: !!work?.submittedAt || (idx > 0 && idx - 1 < stageIndex),
      })),
    },
  ];

  if (customModules.length > 0) {
    sections.push({
      id: "custom-modules",
      title: "Extended Engineering Modules",
      items: customModules.map((cm, idx) => ({
        id: cm.slug,
        label: `${PROJECT_MODULES.length + idx}. ${cm.title}`,
        sublabel: cm.description,
        href: lmsProjectHref(slug, cm.slug),
      })),
    });
  }

  sections.push({ id: "delivery", title: "Delivery", items: [{ id: "submission", label: "Deliverables and feedback", href: lmsProjectHref(slug, "submission"), completed: !!work?.submittedAt }] });
  const allFlatItems = sections.flatMap((s) => s.items);
  const activeItemId = activeSlug || "overview";
  const activeIdx = allFlatItems.findIndex((i) => i.id === activeItemId);
  const prevItem = activeIdx > 0 ? allFlatItems[activeIdx - 1] : null;
  const nextItem = activeIdx >= 0 && activeIdx < allFlatItems.length - 1 ? allFlatItems[activeIdx + 1] : null;
  const checkedCount = checklist.filter((item) => work?.checklist.includes(item)).length;
  const progressPct = work?.submittedAt ? 100 : checklist.length ? Math.floor((checkedCount / checklist.length) * 90) : Math.max(0, stageIndex) * 18;

  let stageLesson = null;
  let stageAuthorName: string | null = null;
  if (builtInModule?.stage) {
    const loaded = await loadOrCreateModuleLesson(slug, builtInModule.stage);
    stageLesson = "error" in loaded ? null : loaded.moduleLesson;
    if (stageLesson?.authorId) {
      const a = await prisma.user.findUnique({ where: { id: stageLesson.authorId }, select: { name: true } });
      stageAuthorName = a?.name ?? null;
    }
  } else if (customModule?.authorId) {
    const a = await prisma.user.findUnique({ where: { id: customModule.authorId }, select: { name: true } });
    stageAuthorName = a?.name ?? null;
  }

  return (
    <LmsWorkspaceShell
      backHref={linkedPath ? lmsLinks.path(linkedPath.path.slug) : "/lms"}
      backLabel={linkedPath?.path.title ?? "My Learning"}
      eyebrow="Guided project"
      title={project.title}
      sidebarTitle="Project Modules"
      sections={sections}
      activeItemId={activeItemId}
      progressPct={progressPct}
      progressLabel={`${progressPct}% complete`}
      trackActivity
      badges={
        <div className="hidden md:flex items-center gap-2">
          <DifficultyPill level={project.difficulty} />
        </div>
      }
      headerActions={
        isInstructor ? (
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/lessons/generate?mode=project&project=${slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange/35 bg-orange/10 px-3.5 py-1.5 text-xs font-semibold text-orange hover:bg-orange/15"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Lesson</span>
            </Link>
            <AddModuleButton projectSlug={slug} workspace path={linkedPath?.path.slug} />
          </div>
        ) : undefined
      }
    >
      {activeSlug === "submission" && <WorkSubmission kind="project" slug={slug} work={work} checklist={checklist}
        stages={PROJECT_MODULES.flatMap((module) => module.stage ? [{ id: module.stage, title: module.title }] : [])}
        signedIn={!!userId} returnHref={lmsProjectHref(slug, "submission")} />}
      {/* OVERVIEW */}
      {activeSlug === "" && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-3xl border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-6 sm:p-8 space-y-4">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)]" />
            <div className="flex flex-wrap items-center gap-2">
              <DifficultyPill level={project.difficulty} />
              <MetaPill>{project.estimatedHours} hours</MetaPill>
              {project.path && <MetaPill>{project.path.title} path</MetaPill>}
            </div>
            <h2 className="font-serif text-3xl text-cream">{project.title}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-text-muted">{project.summary}</p>
            <div className="pt-2">
              <Link
                href={lmsProjectHref(slug, PROJECT_MODULES[1].slug)}
                className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)]"
              >
                Start Stage 1: Requirements
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <section className={`${panel} space-y-3`}>
            <h2 className="font-serif text-2xl text-cream">Objectives</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm text-text-muted">{checklist.map((item) => <li key={item}>{item}</li>)}</ul>
            <Link className={secondary} href={lmsProjectHref(slug, "submission")}>Open deliverable checklist</Link>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-3">
              <h3 className="font-serif text-xl text-cream">Problem Statement</h3>
              <p className="text-sm leading-relaxed text-text">{project.problemStatement}</p>
              <div className="border-t border-white/[0.06] pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted mb-1">
                  Business Context
                </p>
                <p className="text-sm leading-relaxed text-text-muted">{project.businessContext}</p>
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-4">
              <h3 className="font-serif text-xl text-cream">Architecture &amp; Files</h3>
              <p className="rounded-xl border border-white/[0.07] bg-[#0C0B0A] p-4 font-mono text-xs leading-relaxed text-text">
                {project.architecture}
              </p>
              <div className="flex flex-wrap gap-2">
                {techStack.map((tech) => (
                  <MetaPill key={tech}>{tech}</MetaPill>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                {project.starterRepoUrl && (
                  <a
                    href={project.starterRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-cream hover:border-orange/50"
                  >
                    <FolderGit2 className="h-3.5 w-3.5 text-orange" />
                    Starter Repo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {project.datasetUrl && (
                  <a
                    href={project.datasetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-cream/20 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-cream hover:border-orange/50"
                  >
                    <Database className="h-3.5 w-3.5 text-orange" />
                    Dataset
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* BUILT-IN STAGE MODULE */}
      {builtInModule?.stage && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-orange">
              Stage {STAGES.indexOf(builtInModule.stage) + 1} of {STAGES.length}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-cream">{builtInModule.title}</h2>
            <p className="text-sm text-text-muted">{builtInModule.description}</p>
          </div>

          {stageLesson && (
            <LessonViewer
              key={stageLesson.id}
              breadcrumb={[project.title, builtInModule.title]}
              title={builtInModule.title}
              positionLabel={`Stage ${STAGES.indexOf(builtInModule.stage) + 1} of ${STAGES.length}`}
              authorName={stageAuthorName}
              showAuthor={stageLesson.showAuthor}
              initialGeneratedHtml={stageLesson.generatedHtml}
              initialVariants={stageLesson.variants as unknown as LessonVariants | null}
              initialInteractivity={parseInteractivity(stageLesson.interactivity)}
              endpoints={{
                generate: `/api/projects/${slug}/modules/${builtInModule.stage}/lesson/generate`,
                easyRead: `/api/projects/${slug}/modules/${builtInModule.stage}/lesson/easy-read`,
                deeper: `/api/projects/${slug}/modules/${builtInModule.stage}/lesson/deeper`,
                breakdown: `/api/projects/${slug}/modules/${builtInModule.stage}/lesson/breakdown`,
                visualize: `/api/projects/${slug}/modules/${builtInModule.stage}/lesson/visualize`,
                revise: `/api/projects/${slug}/modules/${builtInModule.stage}/lesson/revise`,
              }}
              canManage={isInstructor}
              clearEndpoint={`/api/projects/${slug}/modules/${builtInModule.stage}/lesson`}
              downloadFilename={`${builtInModule.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`}
            />
          )}

          <StageEditor
            slug={slug}
            stage={builtInModule.stage}
            isInstructor={isInstructor}
            requirements={requirements}
            architecture={project.architecture}
            techStack={techStack}
            starterRepoUrl={project.starterRepoUrl}
            datasetUrl={project.datasetUrl}
            tasks={tasks}
          >
            {builtInModule.stage === "REQUIREMENTS" && (
              <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-4">
                <h3 className="font-serif text-xl text-cream">Requirements Checklist</h3>
                <ul className="space-y-2.5">
                  {requirements.map((r) => (
                    <li key={r} className="flex gap-2.5 text-sm text-text-muted">
                      <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {builtInModule.stage === "ARCHITECTURE" && (
              <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-3">
                <h3 className="font-serif text-xl text-cream">System Architecture</h3>
                <p className="whitespace-pre-line font-mono text-xs leading-relaxed text-text">
                  {project.architecture}
                </p>
              </section>
            )}

            {builtInModule.stage === "IMPLEMENTATION" && (
              <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-4">
                <h3 className="font-serif text-xl text-cream">Implementation Stack &amp; Starter Repo</h3>
                <div className="flex flex-wrap gap-2">
                  {techStack.map((t) => (
                    <MetaPill key={t}>{t}</MetaPill>
                  ))}
                </div>
                {project.starterRepoUrl && (
                  <a
                    href={project.starterRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-4 py-2 text-xs font-semibold text-cream hover:border-orange/50"
                  >
                    <Code2 className="h-3.5 w-3.5 text-orange" />
                    Open Starter Repository
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </section>
            )}
          </StageEditor>
        </div>
      )}

      {/* CUSTOM INSTRUCTOR MODULE */}
      {customModule && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141210] p-6">
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-orange">
                Extended Module
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-cream">{customModule.title}</h2>
              <p className="text-sm text-text-muted">{customModule.description}</p>
            </div>
            {isInstructor && (
              <div className="flex items-center gap-3">
                <EditModuleButton
                  projectSlug={slug}
                  moduleSlug={customModule.slug}
                  initialTitle={customModule.title}
                  initialDescription={customModule.description}
                />
                <DeleteModuleButton projectSlug={slug} moduleSlug={customModule.slug} returnHref={lmsProjectHref(slug)} />
              </div>
            )}
          </div>

          <LessonViewer
            key={customModule.id}
            breadcrumb={[project.title, customModule.title]}
            title={customModule.title}
            authorName={stageAuthorName}
            showAuthor={customModule.showAuthor}
            initialGeneratedHtml={customModule.generatedHtml}
            initialVariants={customModule.variants as unknown as LessonVariants | null}
            initialInteractivity={parseInteractivity(customModule.interactivity)}
            endpoints={{
              generate: `/api/projects/${slug}/custom-modules/${customModule.slug}/generate`,
              easyRead: `/api/projects/${slug}/custom-modules/${customModule.slug}/easy-read`,
              deeper: `/api/projects/${slug}/custom-modules/${customModule.slug}/deeper`,
              breakdown: `/api/projects/${slug}/custom-modules/${customModule.slug}/breakdown`,
              visualize: `/api/projects/${slug}/custom-modules/${customModule.slug}/visualize`,
              revise: `/api/projects/${slug}/custom-modules/${customModule.slug}/revise`,
            }}
            canManage={isInstructor}
            downloadFilename={`${customModule.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`}
          />
        </div>
      )}

      {/* Prev / Next Footer Navigation */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#141210] px-5 py-4">
        {prevItem ? (
          <Link
            href={prevItem.href}
            className="inline-flex items-center gap-2 rounded-full border border-cream/20 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {prevItem.label}
          </Link>
        ) : (
          <span />
        )}
        {nextItem && (
          <Link
            href={nextItem.href}
            className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
          >
            {nextItem.label}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </LmsWorkspaceShell>
  );
}
