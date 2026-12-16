"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock,
  FileText,
  FolderDown,
  HelpCircle,
  Lock,
  PlayCircle,
  Search,
  Video,
} from "lucide-react";
import type { LmsModuleGroup } from "../types";

interface LmsModuleCurriculumProps {
  courseId: string;
  courseSlug?: string;
  pathSlug?: string | null;
  modules: LmsModuleGroup[];
  activeLessonId?: string | null;
  /** In player mode, clicking a lesson calls onSelectLesson instead of navigating away. */
  mode?: "landing" | "player";
  onSelectLesson?: (lessonId: string) => void;
}

export function LmsModuleCurriculum({
  courseId,
  courseSlug,
  pathSlug,
  modules,
  activeLessonId,
  mode = "landing",
  onSelectLesson,
}: LmsModuleCurriculumProps) {
  const [search, setSearch] = useState("");
  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    modules.forEach((m, idx) => {
      const hasActive = activeLessonId ? m.lessons.some((l) => l.id === activeLessonId) : false;
      initial[m.id] = hasActive || idx === 0 || mode === "player";
    });
    return initial;
  });

  const allExpanded = modules.length > 0 && modules.every((m) => openIds[m.id]);

  function toggleAll() {
    const nextState = !allExpanded;
    const next: Record<string, boolean> = {};
    modules.forEach((m) => {
      next[m.id] = nextState;
    });
    setOpenIds(next);
  }

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((m) => ({
        ...m,
        lessons: m.lessons.filter(
          (l) =>
            l.title.toLowerCase().includes(q) ||
            (l.summary && l.summary.toLowerCase().includes(q)) ||
            m.title.toLowerCase().includes(q)
        ),
      }))
      .filter((m) => m.lessons.length > 0);
  }, [modules, search]);

  if (modules.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 text-center text-sm text-text-muted">
        Curriculum sections are being prepared for this course.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {mode === "player" ? (
          <div className="relative flex-1 min-w-[160px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted/60" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search curriculum..."
              className="w-full rounded-xl border border-white/[0.1] bg-[#141210] py-2 pl-8 pr-3 text-xs text-cream placeholder:text-text-muted/50 focus:border-orange focus:outline-none"
            />
          </div>
        ) : (
          <p className="text-xs text-text-muted">
            {modules.length} {modules.length === 1 ? "section" : "sections"}
          </p>
        )}
        <button
          type="button"
          onClick={toggleAll}
          className="text-[11px] font-semibold uppercase tracking-wider text-orange hover:underline cursor-pointer"
        >
          {allExpanded ? "Collapse all" : "Expand all"}
        </button>
      </div>

      <div className="space-y-2.5" role={mode === "player" ? "tree" : undefined} aria-label={mode === "player" ? "Course Curriculum" : undefined}>
        {filteredModules.map((mod, mIdx) => {
          const isOpen = search.trim().length > 0 || !!openIds[mod.id];
          const completed = mod.lessons.filter((l) => l.isCompleted).length;
          const totalMinutes = mod.lessons.reduce(
            (sum, l) => sum + (l.durationMinutes ?? l.estimatedMinutes ?? 10),
            0
          );

          return (
            <div
              key={mod.id}
              role={mode === "player" ? "treeitem" : undefined}
              aria-expanded={mode === "player" ? isOpen : undefined}
              className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141210]"
            >
              <button
                type="button"
                onClick={() => setOpenIds((prev) => ({ ...prev, [mod.id]: !isOpen }))}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-orange" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">
                      Section {mIdx + 1}
                    </p>
                    <h4 className="truncate text-sm font-semibold text-cream">{mod.title}</h4>
                  </div>
                </div>
                <div className="shrink-0 text-right text-[11px] text-text-muted tabular-nums">
                  <span>
                    {completed}/{mod.lessons.length}
                  </span>
                  <span className="mx-1.5 opacity-40">·</span>
                  <span>{totalMinutes}m</span>
                </div>
              </button>

              {isOpen && (
                <ul role={mode === "player" ? "group" : undefined} className="divide-y divide-white/[0.05] border-t border-white/[0.06]">
                  {mod.lessons.map((lesson, lIdx) => {
                    const isActive = lesson.id === activeLessonId;
                    const duration = lesson.durationMinutes ?? lesson.estimatedMinutes;
                    const rowInner = (
                      <div
                        className={`flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                          isActive
                            ? "bg-orange/15 border-l-2 border-l-orange"
                            : lesson.isAccessible
                            ? "hover:bg-white/[0.03]"
                            : "opacity-60"
                        }`}
                      >
                        {lesson.isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : isActive ? (
                          <PlayCircle className="h-4 w-4 shrink-0 text-orange" />
                        ) : lesson.isAccessible ? (
                          <Circle className="h-4 w-4 shrink-0 text-text-muted/60" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-text-muted/60" />
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`truncate text-xs sm:text-sm ${
                                isActive ? "font-semibold text-cream" : "text-text"
                              }`}
                            >
                              {lIdx + 1}. {lesson.title}
                            </span>
                            {lesson.isPreview && !lesson.isCompleted && (
                              <span className="shrink-0 rounded-full border border-orange/35 bg-orange/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-orange">
                                Preview
                              </span>
                            )}
                          </div>
                          {mode === "landing" && lesson.summary && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-text-muted">
                              {lesson.summary}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2 text-[11px] text-text-muted tabular-nums">
                          {lesson.lessonType === "QUIZ" ? (
                            <HelpCircle className="h-3.5 w-3.5 text-orange/80" />
                          ) : lesson.lessonType === "RESOURCE" ? (
                            <FolderDown className="h-3.5 w-3.5 text-orange/80" />
                          ) : lesson.lessonType === "ASSIGNMENT" ? (
                            <ClipboardCheck className="h-3.5 w-3.5 text-orange/80" />
                          ) : lesson.hasVideo ? (
                            <Video className="h-3.5 w-3.5 text-text-muted/70" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-text-muted/70" />
                          )}
                          {duration ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {duration}m
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );

                    return (
                      <li key={lesson.id} role={mode === "player" ? "treeitem" : undefined} aria-selected={mode === "player" ? isActive : undefined} className="max-w-full overflow-hidden">
                        {lesson.isAccessible ? (
                          mode === "player" && onSelectLesson ? (
                            <button
                              type="button"
                              aria-current={isActive ? "step" : undefined}
                              onClick={() => onSelectLesson(lesson.id)}
                              className="w-full max-w-full overflow-hidden cursor-pointer"
                            >
                              {rowInner}
                            </button>
                          ) : (
                            <Link
                              href={`/lms/courses/${courseSlug || courseId}/learn/${lesson.id}${
                                pathSlug ? `?path=${encodeURIComponent(pathSlug)}` : ""
                              }`}
                            >
                              {rowInner}
                            </Link>
                          )
                        ) : (
                          rowInner
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
