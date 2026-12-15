"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  CreditCard,
  ExternalLink,
  FileText,
  FolderDown,
  HelpCircle,
  KeyRound,
  Layers,
  Lightbulb,
  Lock,
  Megaphone,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
  Settings2,
  Sparkles,
  StickyNote,
} from "lucide-react";
import { parseVideoUrl } from "@/lib/video";
import { isSubscriberRole } from "@/lib/roles";
import { Avatar } from "@/components/ui/Avatar";
import { PasswordUnlockModal } from "@/features/courses";
import { LMS_ROUTES } from "../routes";
import type { LessonResource, LmsCoursePlayerData } from "../types";
import { LessonViewer } from "./LessonViewer";
import { LessonAiPanel } from "./LessonAiPanel";
import { LmsModuleCurriculum } from "./LmsModuleCurriculum";
import { LmsLessonNotes } from "./LmsLessonNotes";
import { LmsLessonDiscussions } from "./LmsLessonDiscussions";
import { LmsLessonQuiz } from "./LmsLessonQuiz";
import { LmsCourseReviews } from "./LmsCourseReviews";

type WorkspaceTab = "overview" | "qa" | "notes" | "resources" | "quiz" | "ai" | "community";

export function LmsCoursePlayer({ initialData }: { initialData: LmsCoursePlayerData }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [data, setData] = useState<LmsCoursePlayerData>(initialData);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tab, setTab] = useState<WorkspaceTab>("overview");
  const [switching, setSwitching] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [previewResource, setPreviewResource] = useState<LessonResource | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [justEarnedCert, setJustEarnedCert] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { course, modules, activeLesson, prevLessonId, nextLessonId, reviews, announcements, userReview } =
    data;

  const isFree = course.price === 0;
  const isSubscriber = isSubscriberRole(session?.user?.role);
  const priceLabel = isFree ? "Free" : `$${course.price.toFixed(course.price % 1 === 0 ? 0 : 2)}`;

  async function reloadCourse(targetLessonId?: string) {
    const res = await fetch(LMS_ROUTES.player(course.id, targetLessonId));
    if (res.ok) {
      setData(await res.json());
    }
  }

  async function startCheckout() {
    setEnrolling(true);
    setError(null);
    try {
      const res = await fetch(LMS_ROUTES.checkout(course.id), { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push(`/login?callbackUrl=/lms/course/${course.id}`);
        return;
      }
      if (!res.ok || !body.checkoutUrl) {
        setError(body.error || "Could not start checkout");
        return;
      }
      window.location.href = body.checkoutUrl;
    } finally {
      setEnrolling(false);
    }
  }

  async function handleEnroll() {
    if (!session) {
      router.push(`/login?callbackUrl=/lms/course/${course.id}`);
      return;
    }
    if (course.isPasswordProtected && !course.unlockedWithPassword) {
      setUnlockOpen(true);
      return;
    }
    setEnrolling(true);
    setError(null);
    try {
      const res = await fetch(LMS_ROUTES.enroll(course.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 402 || body.requiresPayment) {
        await startCheckout();
        return;
      }
      if (!res.ok) {
        setError(body.error || "Could not enroll in course");
        return;
      }
      await reloadCourse(activeLesson?.id);
    } finally {
      setEnrolling(false);
    }
  }

  async function selectLesson(lessonId: string) {
    if (activeLesson?.id === lessonId) return;
    setSwitching(true);
    setError(null);
    setPreviewResource(null);
    try {
      const res = await fetch(LMS_ROUTES.player(course.id, lessonId));
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not load lesson");
        return;
      }
      setData(body);
      window.history.replaceState(null, "", `/lms/course/${course.id}?lesson=${lessonId}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSwitching(false);
    }
  }

  async function toggleLessonComplete(advance?: "next" | "finish") {
    if (!activeLesson) return;
    if (!session) {
      router.push(`/login?callbackUrl=/lms/course/${course.id}?lesson=${activeLesson.id}`);
      return;
    }

    setSavingProgress(true);
    setError(null);
    const completing = !activeLesson.isCompleted;

    try {
      const res = await fetch(LMS_ROUTES.lessonProgress(course.id, activeLesson.id), {
        method: completing ? "POST" : "DELETE",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not update progress");
        return;
      }

      if (body.certificate) {
        setJustEarnedCert(body.certificate.code);
      }

      const delta = completing ? 1 : -1;
      const nextCompleted = Math.max(0, Math.min(course.totalLessons, course.completedLessons + delta));
      const nextPct =
        course.totalLessons > 0 ? Math.round((nextCompleted / course.totalLessons) * 100) : 0;

      setData((prev) => ({
        ...prev,
        course: {
          ...prev.course,
          completedLessons: nextCompleted,
          progressPct: nextPct,
          certificate: body.certificate ?? prev.course.certificate,
        },
        activeLesson: prev.activeLesson
          ? { ...prev.activeLesson, isCompleted: completing }
          : null,
        modules: prev.modules.map((m) => ({
          ...m,
          lessons: m.lessons.map((l) =>
            l.id === activeLesson.id ? { ...l, isCompleted: completing } : l
          ),
        })),
      }));

      if (completing && advance === "next" && nextLessonId) {
        await selectLesson(nextLessonId);
      }
    } finally {
      setSavingProgress(false);
    }
  }

  async function copyCodeSnippet(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      /* silent */
    }
  }

  const video = activeLesson?.videoUrl ? parseVideoUrl(activeLesson.videoUrl) : null;
  const canTrack = !!session && (course.canViewContent || !!activeLesson?.isPreview);
  const certCode = justEarnedCert || course.certificate?.code || null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Top Cinema Player Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141210] px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            href={course.pathSlug ? `/paths/${course.pathSlug}` : "/courses"}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-text-muted hover:border-orange/40 hover:text-cream transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {course.pathTitle ? course.pathTitle : "Courses"}
          </Link>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-orange">
              LMS Course Workspace
            </p>
            <h1 className="truncate font-heading text-base font-semibold text-cream sm:text-lg">
              {course.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {course.totalLessons > 0 && (
            <div className="flex items-center gap-3 rounded-full border border-white/[0.08] bg-[#0E0D0C] px-4 py-1.5">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-orange transition-[width] duration-500"
                  style={{ width: `${course.progressPct}%` }}
                />
              </div>
              <span className="text-xs font-semibold text-cream tabular-nums">
                {course.completedLessons}/{course.totalLessons} ({course.progressPct}%)
              </span>
            </div>
          )}

          {certCode && (
            <Link
              href={`/lms/certificates/${certCode}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
            >
              <Award className="h-3.5 w-3.5" />
              Certificate
            </Link>
          )}

          {course.canManage && (
            <Link
              href={`/lms/studio/${course.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange/35 bg-orange/10 px-3.5 py-1.5 text-xs font-semibold text-orange hover:bg-orange/15 transition-colors"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Studio</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.02] px-3.5 py-1.5 text-xs font-medium text-text-muted hover:border-cream/30 hover:text-cream transition-colors cursor-pointer"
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
        </div>
      </header>

      {/* Inline Enrollment / Unlock Banner for Non-Enrolled Learners */}
      {!course.canViewContent && (
        <section className="relative overflow-hidden rounded-2xl border border-orange/30 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-5 sm:p-6">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.65)_50%,transparent_90%)]" />
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-orange">
                {activeLesson?.isPreview ? "Preview Mode · Unlock All Modules" : "Enrollment Required"}
              </p>
              <p className="text-sm text-cream">
                {course.isPasswordProtected
                  ? "Enter your cohort access key to unlock every module, quiz, notes, and completion certificate."
                  : course.isSubscriberOnly && !isSubscriber
                  ? "This course is included with AI Bootcamp Subscriber access."
                  : isFree
                  ? "Enroll for free to unlock all modules, save progress, take quizzes, and earn your certificate."
                  : `Enroll for ${priceLabel} to unlock all ${course.totalLessons} lessons, resources, and your certificate.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {course.isSubscriberOnly && !isSubscriber ? (
                <Link
                  href="/dashboard/subscriber"
                  className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Upgrade to Subscriber
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] disabled:opacity-50 cursor-pointer"
                >
                  {course.isPasswordProtected ? (
                    <>
                      <KeyRound className="h-3.5 w-3.5" />
                      Unlock Access Key
                    </>
                  ) : isFree ? (
                    <>
                      <PlayCircle className="h-3.5 w-3.5" />
                      {enrolling ? "Enrolling..." : "Enroll Free & Unlock All"}
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-3.5 w-3.5" />
                      {enrolling ? "Redirecting..." : `Enroll · ${priceLabel}`}
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
          {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
        </section>
      )}

      {/* Certificate Celebration Banner */}
      {justEarnedCert && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-emerald-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-200">
                Course Completed! Your Certificate of Completion is ready.
              </p>
              <p className="text-xs text-emerald-300/80">
                Verification Code: {justEarnedCert}
              </p>
            </div>
          </div>
          <Link
            href={`/lms/certificates/${justEarnedCert}`}
            className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
          >
            Open Certificate
          </Link>
        </div>
      )}

      {/* Split-Pane Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Main Lesson Stage */}
        <div className={`space-y-6 ${sidebarOpen ? "lg:col-span-8 xl:col-span-9" : "lg:col-span-12"}`}>
          {!activeLesson ? (
            <div className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#141210] p-7 sm:p-10">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-orange/30 bg-orange/10 text-orange">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-2">
                  <h2 className="font-serif text-2xl sm:text-3xl text-cream">{course.title}</h2>
                  <p className="text-sm leading-relaxed text-text-muted">{course.description}</p>
                </div>
              </div>

              {course.objectives.length > 0 && (
                <div className="space-y-3 border-t border-white/[0.08] pt-6">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-orange">
                    What you&apos;ll learn
                  </p>
                  <ul className="grid gap-2.5 sm:grid-cols-2">
                    {course.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-text">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {course.syllabus && (
                <div className="space-y-2 border-t border-white/[0.08] pt-6">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">Syllabus</p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-text-muted">{course.syllabus}</p>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Cinema Video Stage */}
              {video && (
                <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black shadow-2xl">
                  {video.kind === "embed" ? (
                    <div className="aspect-video">
                      <iframe
                        src={video.src}
                        title={activeLesson.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : video.kind === "file" ? (
                    <video src={video.src} controls className="aspect-video w-full" />
                  ) : (
                    <a
                      href={video.src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 py-12 text-cream hover:text-orange transition-colors"
                    >
                      <PlayCircle className="h-6 w-6" />
                      <span className="font-medium">Open external lesson video</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}

              {/* Lesson Title + Progress Bar Controls */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-orange">
                      <span>Lesson {activeLesson.position} of {course.totalLessons}</span>
                      {activeLesson.durationMinutes && (
                        <span className="text-text-muted">· {activeLesson.durationMinutes} min</span>
                      )}
                      {switching && <span className="text-text-muted">· Loading...</span>}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-cream">{activeLesson.title}</h2>
                    {activeLesson.summary && (
                      <p className="text-sm text-text-muted leading-relaxed">{activeLesson.summary}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {prevLessonId && (
                      <button
                        type="button"
                        onClick={() => selectLesson(prevLessonId)}
                        disabled={switching}
                        className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-white/[0.02] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10 cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Prev
                      </button>
                    )}

                    {canTrack && (
                      <button
                        type="button"
                        onClick={() => toggleLessonComplete()}
                        disabled={savingProgress}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                          activeLesson.isCompleted
                            ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                            : "border-cream/20 bg-white/[0.02] text-cream hover:border-orange/50"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {activeLesson.isCompleted ? "Completed" : "Mark Complete"}
                      </button>
                    )}

                    {nextLessonId ? (
                      <button
                        type="button"
                        onClick={() =>
                          canTrack && !activeLesson.isCompleted
                            ? toggleLessonComplete("next")
                            : selectLesson(nextLessonId)
                        }
                        disabled={savingProgress || switching}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] cursor-pointer"
                      >
                        {canTrack && !activeLesson.isCompleted ? "Complete & Next" : "Next Lesson"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      canTrack &&
                      !activeLesson.isCompleted && (
                        <button
                          type="button"
                          onClick={() => toggleLessonComplete("finish")}
                          disabled={savingProgress}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] cursor-pointer"
                        >
                          <Award className="h-3.5 w-3.5" />
                          Finish Course
                        </button>
                      )
                    )}
                  </div>
                </div>
                {error && <p className="text-xs text-red-400">{error}</p>}
              </div>

              {/* Interactive LessonViewer (Read / Easy Read / Visualize / Swipe / Deeper / Breakdown) */}
              <LessonViewer
                key={activeLesson.id}
                breadcrumb={[course.title, activeLesson.title]}
                title={activeLesson.title}
                positionLabel={`Lesson ${activeLesson.position} of ${course.totalLessons}`}
                readTimeMinutes={activeLesson.durationMinutes ?? activeLesson.estimatedMinutes}
                authorName={activeLesson.authorName}
                showAuthor={activeLesson.showAuthor}
                initialGeneratedHtml={activeLesson.generatedHtml}
                initialVariants={activeLesson.variants}
                initialInteractivity={activeLesson.interactivity}
                endpoints={{
                  generate: `/api/courses/${course.id}/lessons/${activeLesson.id}/html/generate`,
                  easyRead: `/api/courses/${course.id}/lessons/${activeLesson.id}/html/easy-read`,
                  deeper: `/api/courses/${course.id}/lessons/${activeLesson.id}/html/deeper`,
                  breakdown: `/api/courses/${course.id}/lessons/${activeLesson.id}/html/breakdown`,
                  visualize: `/api/courses/${course.id}/lessons/${activeLesson.id}/html/visualize`,
                  revise: `/api/courses/${course.id}/lessons/${activeLesson.id}/html/revise`,
                }}
                canManage={course.canManage}
                clearEndpoint={`/api/courses/${course.id}/lessons/${activeLesson.id}/html`}
                downloadFilename={`${activeLesson.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`}
              />

              {/* Udemy / Graphy Workspace Tabs */}
              <section className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#141210] p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-4" role="tablist">
                  {(
                    [
                      ["overview", "Text & Code", BookOpen],
                      ["resources", `Files (${activeLesson.resources.length})`, FolderDown],
                      ["qa", "Q&A", MessageSquare],
                      ["notes", "Notes", StickyNote],
                      ["quiz", "Quiz", HelpCircle],
                      ["ai", "AI Tutor", Sparkles],
                      ["community", "Reviews & Updates", Megaphone],
                    ] as const
                  ).map(([key, label, TabIcon]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={tab === key}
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

                {tab === "overview" && (
                  <div className="space-y-6">
                    {activeLesson.objective && (
                      <div className="rounded-xl border border-orange/25 bg-orange/5 p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-orange">
                          Lesson Objective
                        </p>
                        <p className="mt-1 text-sm text-cream">{activeLesson.objective}</p>
                      </div>
                    )}

                    <div className="rounded-2xl border border-white/[0.07] bg-[#0E0D0C] p-5 sm:p-7">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-muted">
                        <FileText className="h-3.5 w-3.5 text-orange" />
                        <span>Lesson Reading Notes</span>
                      </div>
                      <div className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-text">
                        {activeLesson.content}
                      </div>
                    </div>

                    {activeLesson.codeExample && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cream">
                            <Code2 className="h-4 w-4 text-orange" /> Code Example
                          </p>
                          <button
                            type="button"
                            onClick={() => copyCodeSnippet(activeLesson.codeExample!)}
                            className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-[11px] text-text-muted hover:text-cream cursor-pointer"
                          >
                            {copiedCode ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                            {copiedCode ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0C0B0A] p-4 font-mono text-xs leading-relaxed text-cream">
                          <code>{activeLesson.codeExample}</code>
                        </pre>
                      </div>
                    )}

                    {(activeLesson.keyTakeaways.length > 0 || activeLesson.commonMistakes.length > 0) && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {activeLesson.keyTakeaways.length > 0 && (
                          <div className="rounded-xl border border-white/[0.08] bg-[#0E0D0C] p-5 space-y-2.5">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-emerald-300">
                              <Lightbulb className="h-4 w-4" /> Key Takeaways
                            </p>
                            <ul className="space-y-2 text-xs leading-relaxed text-text-muted">
                              {activeLesson.keyTakeaways.map((item, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="text-emerald-400">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {activeLesson.commonMistakes.length > 0 && (
                          <div className="rounded-xl border border-white/[0.08] bg-[#0E0D0C] p-5 space-y-2.5">
                            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-orange">
                              <AlertTriangle className="h-4 w-4" /> Common Pitfalls
                            </p>
                            <ul className="space-y-2 text-xs leading-relaxed text-text-muted">
                              {activeLesson.commonMistakes.map((item, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="text-orange">•</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {course.instructor && (
                      <div className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#0E0D0C] p-4">
                        <Avatar name={course.instructor.name} src={course.instructor.avatarUrl} size="sm" radius="full" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-cream">{course.instructor.name}</p>
                          {course.instructor.bio && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-text-muted">{course.instructor.bio}</p>
                          )}
                        </div>
                        <Link
                          href={`/instructors/${course.instructor.id}`}
                          className="rounded-full border border-cream/20 px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-cream/10"
                        >
                          Profile
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {tab === "resources" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-serif text-xl text-cream">Lesson Files &amp; Resources</h3>
                      <p className="text-xs text-text-muted">Preview files inline or open repositories, slides, PDFs, and datasets.</p>
                    </div>
                    {activeLesson.resources.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-white/[0.1] p-8 text-center text-sm text-text-muted">
                        <FolderDown className="mx-auto mb-2 h-6 w-6 text-orange/70" />
                        No files attached to this lesson yet. Instructors can attach files in Course Studio.
                      </div>
                    ) : (
                      <>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {activeLesson.resources.map((res, i) => {
                            const selected = previewResource?.url === res.url;
                            return (
                              <div
                                key={i}
                                className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors ${
                                  selected
                                    ? "border-orange/50 bg-orange/10"
                                    : "border-white/[0.08] bg-[#0E0D0C] hover:border-orange/40"
                                }`}
                              >
                                <div className="min-w-0">
                                  <span className="rounded-full border border-orange/30 bg-orange/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-orange">
                                    {res.kind}
                                  </span>
                                  <p className="mt-1.5 truncate text-sm font-semibold text-cream">{res.title}</p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {(res.kind === "pdf" || res.kind === "slides" || res.kind === "docs") && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewResource(selected ? null : res)}
                                      className="rounded-full border border-cream/20 px-3 py-1 text-[11px] font-semibold text-cream hover:bg-cream/10 cursor-pointer"
                                    >
                                      {selected ? "Close" : "Preview"}
                                    </button>
                                  )}
                                  <a
                                    href={res.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Open ${res.title}`}
                                    className="rounded-full border border-white/10 p-2 text-text-muted hover:text-orange"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {previewResource && (
                          <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0C0B0A]">
                            <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-2.5 text-xs">
                              <span className="font-semibold text-cream">{previewResource.title}</span>
                              <a
                                href={previewResource.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-orange hover:underline"
                              >
                                Open full file <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                            <iframe
                              title={previewResource.title}
                              src={previewResource.url}
                              className="h-[520px] w-full bg-white"
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {tab === "qa" && (
                  <LmsLessonDiscussions
                    key={activeLesson.id}
                    courseId={course.id}
                    lessonId={activeLesson.id}
                    signedIn={!!session}
                    canModerate={course.canManage}
                    currentUserId={session?.user?.id}
                  />
                )}

                {tab === "notes" && (
                  <LmsLessonNotes
                    key={activeLesson.id}
                    lessonId={activeLesson.id}
                    lessonTitle={activeLesson.title}
                    signedIn={!!session}
                  />
                )}

                {tab === "quiz" && (
                  <LmsLessonQuiz key={activeLesson.id} lessonId={activeLesson.id} signedIn={!!session} />
                )}

                {tab === "ai" && (
                  session ? (
                    <LessonAiPanel
                      key={activeLesson.id}
                      courseId={course.id}
                      lessonId={activeLesson.id}
                      lessonTitle={activeLesson.title}
                    />
                  ) : (
                    <div className="p-6 text-center text-sm text-text-muted">
                      Sign in to chat with the grounded AI Study Assistant for this lesson.
                    </div>
                  )
                )}

                {tab === "community" && (
                  <div className="space-y-8">
                    {announcements.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="font-serif text-xl text-cream">Instructor Announcements</h3>
                        {announcements.map((a) => (
                          <div key={a.id} className="rounded-xl border border-white/[0.08] bg-[#0E0D0C] p-4 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-cream">{a.title}</p>
                              <span className="text-[11px] text-text-muted">
                                {new Date(a.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap text-xs text-text-muted leading-relaxed">{a.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <LmsCourseReviews
                      courseId={course.id}
                      initialReviews={reviews}
                      initialUserReview={userReview}
                      canReview={course.isEnrolled || course.canManage}
                    />
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Right: Collapsible Curriculum Sidebar */}
        {sidebarOpen && (
          <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 rounded-2xl border border-white/[0.08] bg-[#141210] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-orange" />
                <h2 className="font-serif text-lg text-cream">Course Content</h2>
              </div>
              <span className="text-[11px] text-text-muted tabular-nums">
                {course.completedLessons}/{course.totalLessons}
              </span>
            </div>
            <div className="max-h-[72vh] overflow-y-auto pr-1" data-lenis-prevent>
              <LmsModuleCurriculum
                courseId={course.id}
                modules={modules}
                activeLessonId={activeLesson?.id}
                mode="player"
                onSelectLesson={selectLesson}
              />
            </div>
          </aside>
        )}
      </div>

      <PasswordUnlockModal
        courseId={course.id}
        classTitle={course.title}
        isOpen={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onUnlocked={() => {
          setUnlockOpen(false);
          reloadCourse(activeLesson?.id);
        }}
      />
    </div>
  );
}
