"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { FolderGit2, Building2 } from "lucide-react";
import { DifficultyPill, MetaPill, CatalogueCard, EmptyState } from "@/components/learning/primitives";
import { Icon } from "@/components/ui/Icon";
import { InstructorAddCard } from "@/components/learning/InstructorAddCard";
import { CompanySimulationGrid } from "@/components/learning/CompanySimulationCards";

const TIERS = [
  { level: "BEGINNER", title: "Beginner", blurb: "One new idea at a time, shipped end to end." },
  { level: "INTERMEDIATE", title: "Intermediate", blurb: "Several moving parts, measured rather than assumed." },
  { level: "ADVANCED", title: "Advanced", blurb: "Systems with real coordination and real failure modes." },
  { level: "PRODUCTION", title: "Production", blurb: "What a team would actually run, evaluation and all." },
] as const;

interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  estimatedHours: number;
  isCapstone: boolean;
  techStack: string[] | any;
  company?: string | null;
  path?: { title: string } | null;
}

interface ProjectsTabsViewProps {
  projects: ProjectItem[];
}

function ProjectsTabsInner({ projects }: ProjectsTabsViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const tabParam = searchParams.get("tab");
  const initialTab = tabParam === "simulation" || tabParam === "company" ? "simulation" : "guided";
  const [activeTab, setActiveTab] = useState<"guided" | "simulation">(initialTab);

  useEffect(() => {
    if (tabParam === "simulation" || tabParam === "company") {
      setActiveTab("simulation");
    } else if (tabParam === "guided") {
      setActiveTab("guided");
    }
  }, [tabParam]);

  const handleTabChange = (tab: "guided" | "simulation") => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const guidedProjects = projects.filter((p) => !p.company);

  return (
    <div className="space-y-10">
      {/* ── Subtabs Selector ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black-line pb-6">
        <div className="flex flex-wrap items-center gap-3">
          {/* Guided Projects Tab */}
          <button
            type="button"
            onClick={() => handleTabChange("guided")}
            className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "guided"
                ? "bg-orange text-white shadow-md shadow-orange/25 ring-1 ring-orange/40"
                : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
            }`}
          >
            <FolderGit2 className="w-4 h-4" />
            <span>Guided Projects</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-sans ${
                activeTab === "guided"
                  ? "bg-black/20 text-white"
                  : "bg-white/[0.06] text-text-muted"
              }`}
            >
              {guidedProjects.length}
            </span>
          </button>

          {/* Company Simulation Tab */}
          <button
            type="button"
            onClick={() => handleTabChange("simulation")}
            className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "simulation"
                ? "bg-orange text-white shadow-md shadow-orange/25 ring-1 ring-orange/40"
                : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Company Simulation</span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-sans ${
                activeTab === "simulation"
                  ? "bg-black/20 text-white"
                  : "bg-white/[0.06] text-text-muted"
              }`}
            >
              4
            </span>
          </button>
        </div>

        <p className="text-xs text-text-muted max-w-sm text-left sm:text-right">
          {activeTab === "guided"
            ? "Tiered curriculum briefs sequenced from Beginner to Production"
            : "Production toolchains modeled on Microsoft & Apple AI teams"}
        </p>
      </div>

      {/* ── Subtab 1: Guided Projects ── */}
      {activeTab === "guided" && (
        <div className="space-y-14 animate-in fade-in duration-200">
          {guidedProjects.length === 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <InstructorAddCard
                type="project"
                label="Add New Project"
                sublabel="Create a project brief for students"
              />
              <div className="md:col-span-1 lg:col-span-2">
                <EmptyState
                  icon={<Icon name="project" size={28} />}
                  title="No projects yet"
                  body="Seed the database to load the project catalogue."
                />
              </div>
            </div>
          ) : (
            TIERS.map((tier) => {
              const tierProjects = guidedProjects.filter(
                (p) => p.difficulty === tier.level
              );
              return (
                <section key={tier.level} className="space-y-6">
                  <div className="flex flex-wrap items-baseline gap-3 border-b border-black-line pb-4">
                    <h2 className="font-serif text-2xl text-text">{tier.title}</h2>
                    <p className="text-sm text-text-muted">{tier.blurb}</p>
                  </div>
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {/* Instructor-only: Add New Project card per tier */}
                    <InstructorAddCard
                      type="project"
                      label="Add New Project"
                      sublabel={`Add a ${tier.title.toLowerCase()} project`}
                    />
                    {tierProjects.map((project) => (
                      <CatalogueCard
                        key={project.id}
                        href={`/lms/projects/${project.slug}`}
                        title={project.title}
                        summary={project.summary}
                        glow={project.isCapstone ? "glow-br" : "glow-tl"}
                        pills={
                          <>
                            <DifficultyPill level={project.difficulty} />
                            <MetaPill>{project.estimatedHours}h</MetaPill>
                            {project.isCapstone && (
                              <MetaPill className="!border-cream/30 !bg-cream/10 !text-cream">
                                Capstone
                              </MetaPill>
                            )}
                          </>
                        }
                        footer={
                          <span>
                            {(project.techStack as string[]).slice(0, 4).join(" · ")}
                            {project.path ? ` — ${project.path.title} path` : ""}
                          </span>
                        }
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* ── Subtab 2: Company Simulation ── */}
      {activeTab === "simulation" && (
        <div className="space-y-8 animate-in fade-in duration-200">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-black-line pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-orange">Enterprise Track</span>
                <span className="h-1 w-1 rounded-full bg-orange/60" />
                <span className="text-xs text-text-muted">Shared Entity</span>
              </div>
              <h2 className="font-serif text-2xl text-text mt-1">Company Simulation</h2>
            </div>
            <p className="text-sm text-text-muted max-w-xl">
              Real-world engineering scenarios modeled on Microsoft and Apple production AI teams. Experience company-specific toolchains, privacy constraints, and enterprise architecture.
            </p>
          </div>

          <CompanySimulationGrid showCompanyPicker={true} />
        </div>
      )}
    </div>
  );
}

export function ProjectsTabsView({ projects }: ProjectsTabsViewProps) {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-white/[0.02]" />}>
      <ProjectsTabsInner projects={projects} />
    </Suspense>
  );
}

