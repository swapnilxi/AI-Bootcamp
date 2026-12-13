"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCompanySimulations, useSimulationProject } from "@/lib/simulationStore";
import { CompanyPill, DifficultyPill, MetaPill, ProgressBar } from "./primitives";
import { AppleIcon, MicrosoftIcon } from "@/components/ui/CompanyIcons";
import type { SimulationCompany } from "@/data/companySimulations";
import { CheckCircle2, Circle, Edit3, ArrowRight } from "lucide-react";

interface SimulationDetailControlProps {
  projectSlug: string;
}

export function SimulationDetailControl({ projectSlug }: SimulationDetailControlProps) {
  const router = useRouter();
  const { allProjects } = useCompanySimulations();
  const { project, toggleTask, updateNotes, completedCount, totalTasks, progressPercent } =
    useSimulationProject(projectSlug);

  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  if (!project) return null;

  const currentCompany: SimulationCompany = project.company;
  const companySimulations = allProjects.filter((p) => p.company === currentCompany);
  const otherCompany: SimulationCompany = currentCompany === "Microsoft" ? "Apple" : "Microsoft";
  const otherCompanySimulations = allProjects.filter((p) => p.company === otherCompany);

  const activeNotes = notesDraft !== null ? notesDraft : project.notes || "";

  function handleCompanySelect(company: SimulationCompany) {
    if (company === currentCompany) return;
    const targetProject = allProjects.find((p) => p.company === company);
    if (targetProject) {
      router.push(`/projects/${targetProject.slug}`);
    }
  }

  function handleNotesBlur() {
    if (notesDraft !== null) {
      updateNotes(notesDraft);
    }
  }

  return (
    <div className="space-y-8">
      {/* ── Top Bar: Company Simulation Header & Company Picker ── */}
      <div className="relative overflow-hidden rounded-2xl border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-6 sm:p-7 space-y-5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85)]">
        <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.5)_50%,transparent_90%)] pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-widest text-orange">
                Company Simulation
              </span>
              <span className="text-xs text-text-muted">·</span>
              <span className="text-xs text-text-muted">Shared Entity</span>
            </div>
            <h3 className="font-heading text-lg font-semibold tracking-tight text-text leading-snug">
              Active Company Track: <span className="text-gold">{project.company}</span>
            </h3>
          </div>

          {/* Company Picker (Microsoft | Apple) */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted mr-1">Switch Company:</span>
            <button
              type="button"
              onClick={() => handleCompanySelect("Microsoft")}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                currentCompany === "Microsoft"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/30 ring-2 ring-blue-400/40"
                  : "border border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"
              }`}
            >
              <MicrosoftIcon className="w-3.5 h-3.5" />
              <span>Microsoft</span>
            </button>
            <button
              type="button"
              onClick={() => handleCompanySelect("Apple")}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer ${
                currentCompany === "Apple"
                  ? "bg-sky-600 text-white shadow-md shadow-sky-500/30 ring-2 ring-sky-400/40"
                  : "border border-sky-400/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
              }`}
            >
              <AppleIcon className="w-3.5 h-3.5" />
              <span>Apple</span>
            </button>
          </div>
        </div>

        {/* Projects in this Company Track */}
        <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-text-muted mr-1">
            {currentCompany} Simulations:
          </span>
          {companySimulations.map((p) => {
            const isActive = p.slug === projectSlug;
            return (
              <Link
                key={p.id}
                href={`/projects/${p.slug}`}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? "bg-orange text-white shadow-sm font-semibold"
                    : "border border-line bg-surface/50 text-muted hover:text-ink hover:border-orange/30"
                }`}
              >
                <span>{p.title}</span>
                {isActive && <span className="text-[10px] opacity-80">(Active)</span>}
              </Link>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="pt-1">
          <ProgressBar
            value={progressPercent}
            label={`Simulation Progress (${completedCount}/${totalTasks} Tasks)`}
          />
        </div>
      </div>

      {/* ── Interactive Task Checklist ── */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-black-line pb-3">
          <div>
            <h2 className="font-serif text-2xl text-text">Simulation Task Checklist</h2>
            <p className="text-xs text-text-muted mt-0.5">
              Check off tasks as you build. Progress syncs across the Paths view and Projects view in real time.
            </p>
          </div>
          <span className="text-xs font-semibold text-orange">
            {progressPercent}% Complete
          </span>
        </div>

        <div className="grid gap-3">
          {project.tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => toggleTask(task.id)}
              className={`editorial-card p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 select-none ${
                task.completed
                  ? "border-emerald-500/30 bg-emerald-500/[0.03]"
                  : "border-line hover:border-orange/30 bg-surface/30"
              }`}
            >
              <button
                type="button"
                className="mt-0.5 shrink-0 text-text transition-colors"
                aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
              >
                {task.completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Circle className="w-5 h-5 text-muted hover:text-orange" />
                )}
              </button>

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-sm font-semibold transition-colors ${
                      task.completed ? "line-through text-text-muted" : "text-text"
                    }`}
                  >
                    {task.title}
                  </p>
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border border-white/[0.08] bg-white/[0.03] text-text-muted">
                    {task.stage}
                  </span>
                </div>
                <p className="text-xs text-text-muted leading-relaxed">{task.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Engineering Workspace Notes ── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-orange" />
            <h3 className="font-serif text-lg text-text">Simulation Engineering Notes</h3>
          </div>
          <span className="text-xs text-text-muted">Autosaved to shared store</span>
        </div>
        <textarea
          rows={3}
          value={activeNotes}
          onChange={(e) => setNotesDraft(e.target.value)}
          onBlur={handleNotesBlur}
          placeholder="Keep engineering notes, implementation decisions, and test logs here. Synced across all views..."
          className="w-full rounded-xl border border-line bg-surface/50 p-4 text-sm text-ink placeholder:text-muted/50 focus:border-orange focus:outline-none focus:ring-1 focus:ring-orange/30 transition-all resize-none"
        />
      </section>
    </div>
  );
}

