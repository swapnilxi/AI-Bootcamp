"use client";

import React, { useState } from "react";
import { useCompanySimulations } from "@/lib/simulationStore";
import { DifficultyPill, MetaPill, CompanyPill, CatalogueCard } from "./primitives";
import { AppleIcon, MicrosoftIcon } from "@/components/ui/CompanyIcons";
import { InstructorAddCard } from "@/components/learning/InstructorAddCard";
import type { SimulationCompany } from "@/data/companySimulations";

interface CompanySimulationGridProps {
  initialCompany?: SimulationCompany | "ALL";
  showCompanyPicker?: boolean;
}

export function CompanySimulationGrid({
  initialCompany = "ALL",
  showCompanyPicker = true,
}: CompanySimulationGridProps) {
  const [selectedCompany, setSelectedCompany] = useState<SimulationCompany | "ALL">(initialCompany);
  const { allProjects } = useCompanySimulations();

  const filteredProjects =
    selectedCompany === "ALL"
      ? allProjects
      : allProjects.filter((p) => p.company === selectedCompany);

  return (
    <div className="space-y-6">
      {/* Pill-style option selector at the top */}
      {showCompanyPicker && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCompany("ALL")}
            className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              selectedCompany === "ALL"
                ? "bg-orange text-white shadow-md shadow-orange/20"
                : "border border-black-line bg-black-raised/70 text-text-muted hover:text-text hover:border-orange/40 dark:border-white/[0.1] dark:bg-white/[0.02]"
            }`}
          >
            All Companies ({allProjects.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCompany("Microsoft")}
            className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
              selectedCompany === "Microsoft"
                ? "bg-blue-600 text-white shadow-md shadow-blue-500/25 ring-1 ring-blue-400/40"
                : "border border-blue-500/30 bg-blue-500/5 text-blue-700 dark:text-blue-200 hover:bg-blue-500/10 hover:border-blue-500/60"
            }`}
          >
            <MicrosoftIcon className="w-3.5 h-3.5" />
            <span>Microsoft</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedCompany("Apple")}
            className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
              selectedCompany === "Apple"
                ? "bg-sky-600 text-white shadow-md shadow-sky-500/25 ring-1 ring-sky-400/40"
                : "border border-sky-400/30 bg-sky-500/5 text-sky-700 dark:text-sky-200 hover:bg-sky-500/10 hover:border-sky-400/60"
            }`}
          >
            <AppleIcon className="w-3.5 h-3.5" />
            <span>Apple</span>
          </button>
        </div>
      )}

      {/* Grid of Simulation Projects */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Instructor-only Add Card for Company Simulation */}
        <InstructorAddCard
          type="project"
          company={selectedCompany !== "ALL" ? selectedCompany : "Microsoft"}
          label={
            selectedCompany !== "ALL"
              ? `Add ${selectedCompany} Project`
              : "Add Simulation Project"
          }
          sublabel={
            selectedCompany !== "ALL"
              ? `Create a ${selectedCompany} simulation brief`
              : "Create an enterprise simulation brief"
          }
        />

        {filteredProjects.map((project) => {
          const completedTasks = project.tasks.filter((t) => t.completed).length;
          const totalTasks = project.tasks.length;
          const hasProgress = completedTasks > 0;

          return (
            <CatalogueCard
              key={project.id}
              href={`/lms/simulations/${project.slug}`}
              title={project.title}
              summary={project.summary}
              glow="glow-tl"
              pills={
                <>
                  <CompanyPill company={project.company} />
                  <DifficultyPill level={project.difficulty} />
                  <MetaPill>{project.estimatedHours}h</MetaPill>
                  {hasProgress && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider bg-orange/15 text-orange border border-orange/30">
                      {completedTasks}/{totalTasks} tasks
                    </span>
                  )}
                </>
              }
              footer={
                <div className="flex items-center justify-between gap-3 text-xs text-text-muted">
                  <span className="truncate">
                    {project.techStack.slice(0, 4).join(" · ")}
                  </span>
                  <span className="shrink-0 font-semibold text-orange group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                    Launch Brief →
                  </span>
                </div>
              }
            />
          );
        })}
      </div>
    </div>
  );
}
