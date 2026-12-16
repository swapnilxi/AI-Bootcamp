"use client";

import React, { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { LearningActivity } from "./LearningActivity";
import { MobileCurriculum } from "./MobileCurriculum";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Layers,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
} from "lucide-react";

export interface LmsSidebarItem {
  id: string;
  label: string;
  sublabel?: string;
  href: string;
  completed?: boolean;
  durationLabel?: string;
}

export interface LmsSidebarSection {
  id: string;
  title: string;
  items: LmsSidebarItem[];
}

export interface LmsWorkspaceShellProps {
  backHref: string;
  backLabel: string;
  eyebrow: string;
  title: string;
  badges?: ReactNode;
  headerActions?: ReactNode;
  progressLabel?: string;
  progressPct?: number;
  sidebarTitle?: string;
  sections: LmsSidebarSection[];
  activeItemId: string;
  trackActivity?: boolean;
  children: ReactNode;
}

/**
 * Shared Udemy-style split-pane LMS application shell used by Projects,
 * Company Simulations, Certifications, and AI Labs so every learning surface
 * runs inside one consistent workspace.
 */
export function LmsWorkspaceShell({
  backHref,
  backLabel,
  eyebrow,
  title,
  badges,
  headerActions,
  progressLabel,
  progressPct,
  sidebarTitle = "Modules",
  sections,
  activeItemId,
  trackActivity = false,
  children,
}: LmsWorkspaceShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const sidebarId = useId();
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    sections.forEach((sec, idx) => {
      init[sec.id] = idx === 0 || sec.items.some((it) => it.id === activeItemId);
    });
    return init;
  });

  const curriculum = (close?: () => void) => (
    <div className="max-h-[58dvh] lg:max-h-[72vh] space-y-2.5 overflow-y-auto pr-1" data-lenis-prevent>
      {sections.map((section) => {
        const isOpen = openSections[section.id] ?? true;
        return (
          <div
            key={section.id}
            className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0E0D0C]"
          >
            <button
              type="button"
              onClick={() =>
                setOpenSections((prev) => ({ ...prev, [section.id]: !isOpen }))
              }
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-white/[0.03] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-2">
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-orange" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" />
                )}
                <div className="min-w-0">
                                  <p className="truncate text-xs font-semibold text-cream">
                    {section.title}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[11px] text-text-muted tabular-nums">
                {section.items.length}
              </span>
            </button>

            {isOpen && (
              <ul className="divide-y divide-white/[0.05] border-t border-white/[0.06]">
                {section.items.map((item) => {
                  const isActive = item.id === activeItemId;
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={close}
                        aria-current={isActive ? "step" : undefined}
                        className={`flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                          isActive
                            ? "bg-orange/15 border-l-2 border-l-orange"
                            : "hover:bg-white/[0.03]"
                        }`}
                      >
                        {item.completed ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : isActive ? (
                          <PlayCircle className="h-4 w-4 shrink-0 text-orange" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-text-muted/50" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-xs sm:text-sm ${
                              isActive ? "font-semibold text-cream" : "text-text"
                            }`}
                          >
                            {item.label}
                          </p>
                          {item.sublabel && (
                            <p className="truncate text-[11px] text-text-muted">
                              {item.sublabel}
                            </p>
                          )}
                        </div>
                        {item.durationLabel && (
                          <span className="shrink-0 text-[11px] text-text-muted tabular-nums">
                            {item.durationLabel}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {trackActivity && <LearningActivity />}
      {/* Top LMS Workspace Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141210] px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href={backHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-text-muted hover:border-orange/40 hover:text-cream transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </Link>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-orange">
              {eyebrow}
            </p>
            <h1 className="truncate font-serif text-xl font-medium leading-snug text-cream sm:text-2xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {badges}
          {typeof progressPct === "number" && (
            <div className="flex items-center gap-3 rounded-full border border-white/[0.08] bg-[#0E0D0C] px-4 py-1.5">
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-label="Completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPct}>
                <div
                  className="h-full rounded-full bg-orange transition-[width] duration-500"
                  style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
                />
              </div>
              {progressLabel && (
                <span className="text-xs font-semibold text-cream tabular-nums">
                  {progressLabel}
                </span>
              )}
            </div>
          )}
          {headerActions}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-expanded={sidebarOpen} aria-controls={sidebarId} aria-label={sidebarOpen ? "Hide modules" : "Show modules"}
            className="hidden min-h-11 items-center gap-1.5 rounded-full border border-white/[0.1] lg:inline-flex bg-white/[0.02] px-3.5 py-1.5 text-xs font-medium text-text-muted hover:border-cream/30 hover:text-cream transition-colors cursor-pointer"
          >
            {sidebarOpen ? (
              <>
                <PanelRightClose className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hide Modules</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Modules</span>
              </>
            )}
          </button>
          <MobileCurriculum title={sidebarTitle}>{curriculum}</MobileCurriculum>
        </div>
      </header>

      {/* Split-Pane Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className={`min-w-0 space-y-6 ${sidebarOpen ? "lg:col-span-8 xl:col-span-9" : "lg:col-span-12"}`}>
          {children}
        </div>

        {sidebarOpen && (
          <aside id={sidebarId} className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 rounded-2xl border border-white/[0.08] bg-[#141210] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-orange" />
                <h2 className="font-serif text-lg text-cream">{sidebarTitle}</h2>
              </div>
              <span className="text-[11px] text-text-muted tabular-nums">
                {sections.reduce((s, sec) => s + sec.items.length, 0)} items
              </span>
            </div>

            {curriculum()}
          </aside>
        )}
      </div>

    </div>
  );
}
