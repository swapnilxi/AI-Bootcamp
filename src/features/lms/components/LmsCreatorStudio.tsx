"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BarChart3,
  ExternalLink,
  FolderPlus,
  Layers,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  Settings2,
  Sparkles,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { LMS_ROUTES } from "../routes";
import type {
  LessonResource,
  LmsCourseAnalytics,
  LmsCoursePlayerData,
  ResourceKind,
} from "../types";

type StudioTab = "curriculum" | "announcements" | "analytics";

export function LmsCreatorStudio({ initialData }: { initialData: LmsCoursePlayerData }) {
  const [data, setData] = useState<LmsCoursePlayerData>(initialData);
  const [tab, setTab] = useState<StudioTab>("curriculum");
  const [analytics, setAnalytics] = useState<LmsCourseAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Module creation
  const [modTitle, setModTitle] = useState("");
  const [modSummary, setModSummary] = useState("");
  const [creatingMod, setCreatingMod] = useState(false);

  // Announcement creation
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [postingAnn, setPostingAnn] = useState(false);

  // Resource attachment editor
  const [resourceLessonId, setResourceLessonId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resKind, setResKind] = useState<ResourceKind>("link");
  const [savingRes, setSavingRes] = useState(false);
  const [lessonResourcesMap, setLessonResourcesMap] = useState<Record<string, LessonResource[]>>({});

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const courseId = data.course.id;

  const refreshPlayer = useCallback(async () => {
    const res = await fetch(LMS_ROUTES.player(courseId));
    if (res.ok) {
      setData(await res.json());
    }
  }, [courseId]);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const res = await fetch(LMS_ROUTES.analytics(courseId));
      if (res.ok) {
        const json = await res.json();
        setAnalytics(json.analytics);
      }
    } finally {
      setLoadingAnalytics(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (tab === "analytics" && !analytics) {
      loadAnalytics();
    }
  }, [tab, analytics, loadAnalytics]);

  async function createModule(e: React.FormEvent) {
    e.preventDefault();
    if (!modTitle.trim()) return;
    setCreatingMod(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(LMS_ROUTES.modules(courseId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: modTitle.trim(),
          summary: modSummary.trim() || null,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not create section");
        return;
      }
      setModTitle("");
      setModSummary("");
      setNotice(`Section "${body.module.title}" created.`);
      await refreshPlayer();
    } finally {
      setCreatingMod(false);
    }
  }

  async function deleteModule(moduleId: string, title: string) {
    if (!window.confirm(`Delete section "${title}"? Lessons inside will stay in the course.`)) return;
    const res = await fetch(LMS_ROUTES.moduleDetail(courseId, moduleId), { method: "DELETE" });
    if (res.ok) {
      setNotice(`Section "${title}" removed.`);
      await refreshPlayer();
    }
  }

  async function assignLessonToModule(lessonId: string, targetModuleId: string) {
    const res = await fetch(`/api/courses/${courseId}/lessons/${lessonId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moduleId: targetModuleId === "unassigned" ? null : targetModuleId }),
    });
    if (res.ok) {
      setNotice("Lesson moved to section.");
      await refreshPlayer();
    }
  }

  async function addResourceToLesson(lessonId: string) {
    if (!resTitle.trim() || !resUrl.trim()) return;
    setSavingRes(true);
    setError(null);
    try {
      const current = lessonResourcesMap[lessonId] ?? [];
      const next: LessonResource[] = [...current, { title: resTitle.trim(), url: resUrl.trim(), kind: resKind }];
      const res = await fetch(LMS_ROUTES.resources(lessonId), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resources: next }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not add resource");
        return;
      }
      setLessonResourcesMap((prev) => ({ ...prev, [lessonId]: body.resources }));
      setResTitle("");
      setResUrl("");
      setNotice("Resource attached to lesson.");
    } finally {
      setSavingRes(false);
    }
  }

  async function publishAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    setPostingAnn(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(LMS_ROUTES.announcements(courseId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: annTitle.trim(), body: annBody.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not publish announcement");
        return;
      }
      setData((prev) => ({
        ...prev,
        announcements: [body.announcement, ...prev.announcements],
      }));
      setAnnTitle("");
      setAnnBody("");
      setNotice("Announcement published and sent to enrolled learners.");
    } finally {
      setPostingAnn(false);
    }
  }

  const realModules = data.modules.filter((m) => m.id !== "unassigned");

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/lms"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted hover:text-orange"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            LMS Portal
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="rounded-full border border-orange/30 bg-orange/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-orange">
              Creator Studio
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl text-cream">{data.course.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/lms/course/${courseId}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-white/[0.02] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10"
          >
            Open in LMS Player
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={`/courses/${courseId}/edit#lessons`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Lesson Authoring
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-4">
        {(
          [
            ["curriculum", "Sections & Resources", Layers],
            ["announcements", "Announcements", Megaphone],
            ["analytics", "Course Analytics", BarChart3],
          ] as const
        ).map(([key, label, TabIcon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              tab === key
                ? "bg-orange text-white shadow-md shadow-orange/20"
                : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
            }`}
          >
            <TabIcon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {tab === "curriculum" && (
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Add Module + Quick Links */}
          <div className="space-y-6 lg:col-span-4">
            <form
              onSubmit={createModule}
              className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#141210] p-5"
            >
              <div className="flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-orange" />
                <h2 className="font-serif text-lg text-cream">Add Course Section</h2>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                  Section Title
                </label>
                <input
                  type="text"
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                  placeholder="e.g. Retrieval-Augmented Generation"
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-3.5 py-2 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                  Summary (optional)
                </label>
                <textarea
                  value={modSummary}
                  onChange={(e) => setModSummary(e.target.value)}
                  rows={2}
                  placeholder="What learners achieve in this section"
                  className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-3.5 py-2 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creatingMod || !modTitle.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {creatingMod ? "Creating..." : "Create Section"}
              </button>
            </form>

            <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">AI Authoring</p>
              <p className="text-xs text-text-muted leading-relaxed">
                Generate full interactive lessons with code playgrounds, visualizations, and quizzes directly into this course.
              </p>
              <Link
                href={`/dashboard/lessons/generate?course=${courseId}`}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-orange/35 bg-orange/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-orange hover:bg-orange/15"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Lesson Studio
              </Link>
            </div>
          </div>

          {/* Right: Modules & Lessons Organization */}
          <div className="space-y-4 lg:col-span-8">
            {data.modules.map((mod, mIdx) => (
              <div
                key={mod.id}
                className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-orange">
                      {mod.id === "unassigned" ? "Unassigned" : `Section ${mIdx + 1}`}
                    </p>
                    <h3 className="font-heading text-base font-semibold text-cream">{mod.title}</h3>
                    {mod.summary && <p className="text-xs text-text-muted">{mod.summary}</p>}
                  </div>
                  {mod.id !== "unassigned" && (
                    <button
                      type="button"
                      onClick={() => deleteModule(mod.id, mod.title)}
                      className="rounded-full border border-white/10 p-2 text-text-muted hover:text-red-400 cursor-pointer"
                      title="Delete section"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {mod.lessons.length === 0 ? (
                  <p className="text-xs text-text-muted">No lessons in this section yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {mod.lessons.map((lesson) => {
                      const isEditingRes = resourceLessonId === lesson.id;
                      const localResources = lessonResourcesMap[lesson.id] ?? [];
                      return (
                        <li
                          key={lesson.id}
                          className="rounded-xl border border-white/[0.07] bg-[#0E0D0C] p-3.5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/lms/course/${courseId}?lesson=${lesson.id}`}
                                className="text-sm font-medium text-cream hover:text-orange transition-colors"
                              >
                                {lesson.title}
                              </Link>
                              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-text-muted">
                                <span>{lesson.durationMinutes ?? lesson.estimatedMinutes}m</span>
                                <span>·</span>
                                <span>{lesson.approvalStatus}</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {realModules.length > 0 && (
                                <select
                                  value={lesson.moduleId ?? "unassigned"}
                                  onChange={(e) => assignLessonToModule(lesson.id, e.target.value)}
                                  className="rounded-lg border border-white/[0.12] bg-[#141210] px-2.5 py-1.5 text-xs text-cream focus:border-orange focus:outline-none"
                                >
                                  <option value="unassigned">Unassigned</option>
                                  {realModules.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.title}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <button
                                type="button"
                                onClick={() => setResourceLessonId(isEditingRes ? null : lesson.id)}
                                className="rounded-full border border-white/10 px-3 py-1 text-[11px] font-semibold text-text-muted hover:border-orange/40 hover:text-cream cursor-pointer"
                              >
                                {isEditingRes ? "Close Resources" : "+ Resource"}
                              </button>
                            </div>
                          </div>

                          {isEditingRes && (
                            <div className="space-y-3 border-t border-white/[0.06] pt-3">
                              {localResources.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {localResources.map((r, ri) => (
                                    <span
                                      key={ri}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-orange/30 bg-orange/10 px-3 py-1 text-[11px] text-orange"
                                    >
                                      [{r.kind}] {r.title}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <div className="grid gap-2 sm:grid-cols-12">
                                <input
                                  type="text"
                                  value={resTitle}
                                  onChange={(e) => setResTitle(e.target.value)}
                                  placeholder="Resource title"
                                  className="sm:col-span-4 rounded-xl border border-white/[0.12] bg-[#141210] px-3 py-1.5 text-xs text-cream"
                                />
                                <input
                                  type="url"
                                  value={resUrl}
                                  onChange={(e) => setResUrl(e.target.value)}
                                  placeholder="https://github.com/..."
                                  className="sm:col-span-5 rounded-xl border border-white/[0.12] bg-[#141210] px-3 py-1.5 text-xs text-cream"
                                />
                                <select
                                  value={resKind}
                                  onChange={(e) => setResKind(e.target.value as ResourceKind)}
                                  className="sm:col-span-3 rounded-xl border border-white/[0.12] bg-[#141210] px-2.5 py-1.5 text-xs text-cream"
                                >
                                  <option value="link">Link</option>
                                  <option value="repo">GitHub Repo</option>
                                  <option value="pdf">PDF</option>
                                  <option value="slides">Slides</option>
                                  <option value="dataset">Dataset</option>
                                  <option value="docs">Docs</option>
                                </select>
                              </div>
                              <button
                                type="button"
                                disabled={savingRes || !resTitle.trim() || !resUrl.trim()}
                                onClick={() => addResourceToLesson(lesson.id)}
                                className="rounded-full bg-orange px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                              >
                                {savingRes ? "Saving..." : "Attach Resource"}
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "announcements" && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={publishAnnouncement}
            className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#141210] p-6 lg:col-span-5"
          >
            <h2 className="font-serif text-xl text-cream">Broadcast Announcement</h2>
            <p className="text-xs text-text-muted">
              Every enrolled student receives an in-app notification and sees this update inside the course player.
            </p>
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement subject"
              className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream"
            />
            <textarea
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              rows={5}
              placeholder="Share new modules, live office hours, or cohort updates..."
              className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream"
            />
            <button
              type="submit"
              disabled={postingAnn || !annTitle.trim() || !annBody.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {postingAnn ? "Broadcasting..." : "Publish Announcement"}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-serif text-xl text-cream">Sent Announcements</h2>
            {data.announcements.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.1] p-8 text-center text-sm text-text-muted">
                No announcements sent for this course yet.
              </div>
            ) : (
              data.announcements.map((a) => (
                <div key={a.id} className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-cream">{a.title}</h3>
                    <span className="text-[11px] text-text-muted">
                      {new Date(a.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-text-muted">{a.body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "analytics" && (
        <div className="space-y-6">
          {loadingAnalytics || !analytics ? (
            <p className="text-sm text-text-muted">Loading course analytics...</p>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
                  <Users className="h-4 w-4 text-orange" />
                  <p className="mt-2 font-serif text-3xl text-cream tabular-nums">{analytics.enrollmentCount}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-text-muted">Enrolled Learners</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
                  <BarChart3 className="h-4 w-4 text-orange" />
                  <p className="mt-2 font-serif text-3xl text-cream tabular-nums">{analytics.completionRatePct}%</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-text-muted">Completion Rate</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
                  <Award className="h-4 w-4 text-emerald-300" />
                  <p className="mt-2 font-serif text-3xl text-cream tabular-nums">{analytics.certificatesIssued}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-text-muted">Certificates Issued</p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
                  <Star className="h-4 w-4 text-orange" />
                  <p className="mt-2 font-serif text-3xl text-cream tabular-nums">
                    {analytics.reviewCount > 0 ? analytics.ratingAvg.toFixed(1) : "—"}
                  </p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-text-muted">
                    Avg Rating ({analytics.reviewCount})
                  </p>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
                  <MessageSquare className="h-4 w-4 text-orange" />
                  <p className="mt-2 font-serif text-3xl text-cream tabular-nums">{analytics.unansweredDiscussions}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-text-muted">Open Q&amp;A Threads</p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-4">
                <h2 className="font-serif text-xl text-cream">Lesson Completion Funnel</h2>
                <div className="space-y-3">
                  {analytics.lessonStats.map((ls, i) => (
                    <div key={ls.id} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-cream">
                          {i + 1}. {ls.title}
                          {ls.moduleTitle && (
                            <span className="ml-2 text-text-muted">({ls.moduleTitle})</span>
                          )}
                        </span>
                        <span className="text-text-muted tabular-nums">
                          {ls.completedCount} completed ({ls.completionPct}%) · {ls.discussionCount} Q&amp;A
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-orange transition-[width] duration-500"
                          style={{ width: `${ls.completionPct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
