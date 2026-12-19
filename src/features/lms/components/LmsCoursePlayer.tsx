"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  ClipboardCheck,
  Code2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  FolderDown,
  HelpCircle,
  KeyRound,
  Layers,
  Lightbulb,
  Lock,
  Maximize2,
  Megaphone,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
  Settings2,
  Sparkles,
  StickyNote,
  Subtitles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { parseVideoUrl } from "@/lib/video";
import { useToast } from "@/components/ui/Toast";
import { isSubscriberRole } from "@/lib/roles";
import { Avatar } from "@/components/ui/Avatar";
import { PasswordUnlockModal } from "@/features/courses";
import { LMS_ROUTES } from "../routes";
import { lmsLinks } from "../links";
import { LearningActivity } from "./LearningActivity";
import { LmsResourceFrame } from "./LmsResourceViewer";
import type { LessonResource, LmsCoursePlayerData } from "../types";
import { LmsModuleCurriculum } from "./LmsModuleCurriculum";
import { MobileCurriculum } from "./MobileCurriculum";
import { ViewerSkeleton } from "./LmsLoading";
import { LmsRequestError, requestLms } from "../request";
import { withLessonCompletion } from "../progress";

const renderViewerLoading = () => <ViewerSkeleton />;

const LessonViewer = dynamic(() => import("./LessonViewer").then((module) => module.LessonViewer), { loading: renderViewerLoading });
const LessonAiPanel = dynamic(() => import("./LessonAiPanel").then((module) => module.LessonAiPanel), { loading: renderViewerLoading });
const LmsLessonNotes = dynamic(() => import("./LmsLessonNotes").then((module) => module.LmsLessonNotes), { loading: renderViewerLoading });
const LmsLessonDiscussions = dynamic(() => import("./LmsLessonDiscussions").then((module) => module.LmsLessonDiscussions), { loading: renderViewerLoading });
const LmsLessonQuiz = dynamic(() => import("./LmsLessonQuiz").then((module) => module.LmsLessonQuiz), { loading: renderViewerLoading });
const LmsCourseReviews = dynamic(() => import("./LmsCourseReviews").then((module) => module.LmsCourseReviews), { loading: renderViewerLoading });

type WorkspaceTab = "overview" | "resources" | "assignment" | "qa" | "notes" | "quiz" | "ai" | "community";

function initialTabForLesson(lesson: LmsCoursePlayerData["activeLesson"]): WorkspaceTab {
  if (!lesson) return "overview";
  if (lesson.lessonType === "QUIZ") return "quiz";
  if (lesson.lessonType === "RESOURCE") return "resources";
  if (lesson.lessonType === "ASSIGNMENT") return "assignment";
  return "overview";
}

export function LmsCoursePlayer({
  initialData,
  pathContext,
}: {
  initialData: LmsCoursePlayerData;
  pathContext?: { slug: string; title: string } | null;
}) {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const toast = useToast();
  const [data, setData] = useState<LmsCoursePlayerData>(initialData);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tab, setTab] = useState<WorkspaceTab>(() => initialTabForLesson(initialData.activeLesson));
  const [switching, setSwitching] = useState(false);
  const [optimistic, setOptimistic] = useState<{ id: string; complete: boolean } | null>(null);
  const savingProgress = !!optimistic;
  const progressRequest = useRef(false);
  const switchingRequest = useRef(false);
  const lastExplicitToggle = useRef(0);
  const savedCompletions = useRef(new Map<string, boolean>());
  const nextCache = useRef<{ id: string; at: number; pending: Promise<LmsCoursePlayerData | null> } | null>(null);
  const lessonHeading = useRef<HTMLHeadingElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [previewResource, setPreviewResource] = useState<LessonResource | null>(() => {
    const firstPdf = initialData.activeLesson?.resources.find((r) => r.kind === "pdf" || /\.pdf$/i.test(r.url));
    return initialData.activeLesson?.lessonType === "RESOURCE" && firstPdf ? firstPdf : null;
  });
  const [copiedCode, setCopiedCode] = useState(false);
  const [justEarnedCert, setJustEarnedCert] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Assignment form state
  const [assignmentText, setAssignmentText] = useState(
    initialData.activeLesson?.assignmentSubmission?.content ?? ""
  );
  const [assignmentRepo, setAssignmentRepo] = useState(
    initialData.activeLesson?.assignmentSubmission?.repoUrl ?? ""
  );
  const [submittingAssignment, setSubmittingAssignment] = useState(false);
  const [assignmentSavedMsg, setAssignmentSavedMsg] = useState<string | null>(null);

  // Video playback persistence refs & controls
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const lastSavedSecRef = useRef<number>(0);
  const autoCompletingRef = useRef<boolean>(false);
  const restoredForLessonRef = useRef<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [captionsOn, setCaptionsOn] = useState<boolean>(false);
  const [currentVideoSec, setCurrentVideoSec] = useState<number>(0);
  const [autoAdvanceSec, setAutoAdvanceSec] = useState<number | null>(null);

  // PDF viewer controls
  const [pdfPage, setPdfPage] = useState<number>(1);
  const [pdfZoom, setPdfZoom] = useState<number>(100);

  const { course, modules, activeLesson, prevLessonId, nextLessonId, reviews, announcements, userReview } =
    optimistic ? withLessonCompletion(data, optimistic.id, optimistic.complete) : data;

  const activePath = pathContext;
  const wasCompleteOnEntry = useRef(initialData.course.totalLessons > 0 && initialData.course.completedLessons === initialData.course.totalLessons);
  useEffect(() => {
    if (!activePath || wasCompleteOnEntry.current || !data.course.totalLessons || data.course.completedLessons !== data.course.totalLessons) return;
    wasCompleteOnEntry.current = true;
    router.push(lmsLinks.path(activePath.slug));
  }, [activePath, data.course.completedLessons, data.course.totalLessons, router]);
  const pathQuery = activePath ? `?path=${encodeURIComponent(activePath.slug)}` : "";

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
        router.push(`/login?callbackUrl=${encodeURIComponent(`/lms/courses/${course.slug}${pathQuery}`)}`);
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
      router.push(`/login?callbackUrl=${encodeURIComponent(`/lms/courses/${course.slug}${pathQuery}`)}`);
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

  const signedInId = session?.user?.id;
  const currentLessonId = activeLesson?.id;
  const progressHref = useCallback((lessonId: string) => LMS_ROUTES.lessonProgress(course.id, lessonId), [course.id]);
  const signIn = useCallback(() => {
    const callbackUrl = lmsLinks.course(course.slug, currentLessonId, activePath?.slug);
    router.replace(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }, [course.slug, currentLessonId, activePath?.slug, router]);
  const showError = useCallback((failure: unknown) => {
    if (failure instanceof LmsRequestError && failure.status === 401) {
      toast.info("Sign in again to continue your lesson.");
      signIn();
      return;
    }
    const message = failure instanceof Error ? failure.message : "Something went wrong. Try again.";
    setError(message);
    toast.error(message);
  }, [signIn, toast]);

  useEffect(() => {
    if (sessionStatus === "unauthenticated") signIn();
  }, [sessionStatus, signIn]);

  useEffect(() => {
    if (!signedInId || !currentLessonId || !course.isEnrolled) return;
    requestLms(progressHref(currentLessonId), {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ observedAt: Date.now() }),
    }, "Your place could not be saved. Reopen the lesson to retry.").catch(showError);
  }, [signedInId, currentLessonId, course.isEnrolled, progressHref, showError]);

  useEffect(() => {
    if (!nextLessonId || !course.canViewContent || !signedInId) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (connection?.saveData) return;
    const timer = window.setTimeout(() => {
      nextCache.current = {
        id: nextLessonId, at: Date.now(),
        pending: requestLms<LmsCoursePlayerData>(LMS_ROUTES.player(course.id, nextLessonId), { cache: "no-store" }).catch(() => null),
      };
    }, 400);
    return () => window.clearTimeout(timer);
  }, [nextLessonId, course.id, course.canViewContent, signedInId]);

  const saveVideoPosition = useCallback((lessonId: string, sec: number, keepalive = false) => {
    if (!signedInId || !Number.isFinite(sec)) return;
    const positionSec = Math.max(0, Math.floor(sec));
    const observedAt = Date.now();
    try { localStorage.setItem(`lms-position:${signedInId}:${lessonId}`, JSON.stringify({ positionSec, observedAt })); } catch { /* Browser storage can be unavailable. */ }
    requestLms(progressHref(lessonId), {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ positionSec, observedAt }), keepalive,
    }).catch((failure) => { if (failure instanceof LmsRequestError && failure.status === 401 && !keepalive) signIn(); });
  }, [signedInId, progressHref, signIn]);

  const selectLesson = useCallback(async (lessonId: string, history: "push" | "pop" = "push") => {
    if (currentLessonId === lessonId || switchingRequest.current || progressRequest.current) return;
    switchingRequest.current = true;
    setSwitching(true);
    setError(null);
    setAutoAdvanceSec(null);
    try {
      const cached = nextCache.current;
      const prefetched = cached?.id === lessonId && Date.now() - cached.at < 30_000 ? await cached.pending : null;
      const payload = prefetched ?? await requestLms<LmsCoursePlayerData>(LMS_ROUTES.player(course.id, lessonId), { cache: "no-store" }, "Could not open that lesson. Try again.");
      const nextLesson = payload.activeLesson;
      if (!nextLesson || nextLesson.id !== lessonId) throw new Error("That lesson is unavailable. Choose another lesson.");
      if (currentLessonId && videoRef.current?.readyState) saveVideoPosition(currentLessonId, videoRef.current.currentTime);
      setData((current) => {
        let next = payload;
        for (const [id, complete] of savedCompletions.current) next = withLessonCompletion(next, id, complete);
        return current.course.certificate ? { ...next, course: { ...next.course, certificate: current.course.certificate } } : next;
      });
      setTab(initialTabForLesson(nextLesson));
      setPreviewResource(nextLesson.lessonType === "RESOURCE" ? nextLesson.resources.find((resource) => resource.kind === "pdf" || /\.pdf$/i.test(resource.url)) ?? null : null);
      setAssignmentText(nextLesson.assignmentSubmission?.content ?? "");
      setAssignmentRepo(nextLesson.assignmentSubmission?.repoUrl ?? "");
      setAssignmentSavedMsg(null);
      setPdfPage(1);
      setPdfZoom(100);
      setCurrentVideoSec(nextLesson.lastPositionSec);
      setVideoFailed(false);
      lastSavedSecRef.current = nextLesson.lastPositionSec;
      restoredForLessonRef.current = null;
      autoCompletingRef.current = false;
      if (history === "push") window.history.pushState(null, "", lmsLinks.course(course.slug, lessonId, activePath?.slug));
      window.scrollTo({ top: 0, behavior: "instant" });
      window.requestAnimationFrame(() => lessonHeading.current?.focus({ preventScroll: true }));
    } catch (failure) {
      showError(failure);
      if (history === "pop" && currentLessonId) window.history.replaceState(null, "", lmsLinks.course(course.slug, currentLessonId, activePath?.slug));
    } finally {
      switchingRequest.current = false;
      setSwitching(false);
    }
  }, [activePath?.slug, course.id, course.slug, currentLessonId, saveVideoPosition, showError]);

  useEffect(() => {
    const onPop = () => {
      const id = window.location.pathname.match(/\/learn\/([^/]+)$/)?.[1];
      if (id) void selectLesson(decodeURIComponent(id), "pop");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [selectLesson]);

  const commitCompletion = useCallback((lessonId: string, completed: boolean, certificate?: LmsCoursePlayerData["course"]["certificate"]) => {
    savedCompletions.current.set(lessonId, completed);
    setData((current) => {
      const next = withLessonCompletion(current, lessonId, completed);
      return certificate ? { ...next, course: { ...next.course, certificate } } : next;
    });
  }, []);

  const updateCompletion = useCallback(async (lessonId: string, complete: boolean, positionSec?: number) => {
    if (!signedInId) { signIn(); return false; }
    if (progressRequest.current || switchingRequest.current) return false;
    progressRequest.current = true;
    setOptimistic({ id: lessonId, complete });
    setError(null);
    try {
      const result = await requestLms<{ completed: boolean; certificate?: LmsCoursePlayerData["course"]["certificate"] }>(progressHref(lessonId), {
        method: complete ? "POST" : "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ positionSec, observedAt: Date.now() }),
      }, "Progress could not be saved. Try again.");
      commitCompletion(lessonId, result.completed, result.certificate);
      if (result.certificate) setJustEarnedCert(result.certificate.code);
      toast.success(result.completed ? "Lesson complete." : "Lesson reopened.");
      return true;
    } catch (failure) {
      showError(failure);
      return false;
    } finally {
      progressRequest.current = false;
      setOptimistic(null);
    }
  }, [signedInId, signIn, progressHref, commitCompletion, showError, toast]);

  const markLessonCompleteNow = useCallback(async (lessonId: string, positionSec?: number) => {
    if (!await updateCompletion(lessonId, true, positionSec)) autoCompletingRef.current = false;
  }, [updateCompletion]);

  const restorePlayback = useCallback((media: HTMLVideoElement) => {
    if (!currentLessonId || restoredForLessonRef.current === currentLessonId || !Number.isFinite(media.duration)) return;
    let position = activeLesson?.lastPositionSec ?? 0;
    try {
      const local = JSON.parse(localStorage.getItem(`lms-position:${signedInId}:${currentLessonId}`) ?? "null");
      const savedAt = Date.parse(activeLesson?.positionUpdatedAt ?? "") || 0;
      if (Number.isFinite(local?.positionSec) && local.observedAt > savedAt) position = local.positionSec;
    } catch { /* The saved server position is available as a fallback. */ }
    restoredForLessonRef.current = currentLessonId;
    media.currentTime = position > 0 && position < media.duration - 0.5 ? position : 0;
    lastSavedSecRef.current = Math.floor(media.currentTime);
    setCurrentVideoSec(media.currentTime);
  }, [activeLesson?.lastPositionSec, activeLesson?.positionUpdatedAt, currentLessonId, signedInId]);

  useEffect(() => {
    if (videoRef.current?.readyState) restorePlayback(videoRef.current);
  }, [restorePlayback]);

  useEffect(() => {
    if (!currentLessonId) return;
    const saveOnHide = () => {
      if (videoRef.current?.readyState) saveVideoPosition(currentLessonId, videoRef.current.currentTime, true);
    };
    const onVisibility = () => { if (document.hidden) saveOnHide(); };
    window.addEventListener("pagehide", saveOnHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", saveOnHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [currentLessonId, saveVideoPosition]);

  // Auto-advance countdown timer
  useEffect(() => {
    if (autoAdvanceSec === null) return;
    if (autoAdvanceSec <= 0) {
      setAutoAdvanceSec(null);
      if (nextLessonId) {
        selectLesson(nextLessonId);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoAdvanceSec((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAdvanceSec, nextLessonId]);

  // Keyboard shortcuts (Space/K = play/pause, [ / ] = prev/next, M = mark complete, C = captions)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "A" || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.key === " " || e.key.toLowerCase() === "k") {
        if (videoRef.current) {
          e.preventDefault();
          if (videoRef.current.paused) videoRef.current.play().catch(() => {});
          else videoRef.current.pause();
        }
      } else if (e.key === "[" && prevLessonId) {
        e.preventDefault();
        selectLesson(prevLessonId);
      } else if (e.key === "]" && nextLessonId) {
        e.preventDefault();
        selectLesson(nextLessonId);
      } else if (e.key.toLowerCase() === "c" && videoRef.current) {
        e.preventDefault();
        setCaptionsOn((v) => !v);
      } else if (e.key.toLowerCase() === "m" && activeLesson) {
        e.preventDefault();
        toggleLessonComplete();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prevLessonId, nextLessonId, activeLesson?.id, activeLesson?.isCompleted]);

  // Sync captions track mode on <video>
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !el.textTracks || el.textTracks.length === 0) return;
    el.textTracks[0].mode = captionsOn ? "showing" : "hidden";
  }, [captionsOn, activeLesson?.id]);

  // Generate a WebVTT captions data URI from the active lesson summary/content
  const captionsSrc = React.useMemo(() => {
    if (!activeLesson) return undefined;
    const text = (activeLesson.summary || activeLesson.objective || activeLesson.title).replace(/\r?\n/g, " ");
    const vtt = `WEBVTT\n\n00:00.000 --> 00:10.000\n${text}\n`;
    return `data:text/vtt;charset=utf-8,${encodeURIComponent(vtt)}`;
  }, [activeLesson]);

  async function handleAssignmentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLesson) return;
    if (!session) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/lms/courses/${course.slug}/learn/${activeLesson.id}${pathQuery}`)}`);
      return;
    }
    setSubmittingAssignment(true);
    setError(null);
    setAssignmentSavedMsg(null);
    try {
      const res = await fetch(LMS_ROUTES.assignment(activeLesson.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: assignmentText, repoUrl: assignmentRepo || null }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Could not submit assignment");
        return;
      }
      if (body.certificate) setJustEarnedCert(body.certificate.code);
      commitCompletion(activeLesson.id, true, body.certificate ?? null);
      setData((prev) => ({
        ...prev,
        activeLesson: prev.activeLesson
          ? { ...prev.activeLesson, assignmentSubmission: body.submission, isCompleted: true }
          : null,
      }));
      toast.success("Assignment submitted.");
      setAssignmentSavedMsg("Assignment submitted and lesson marked complete.");
    } finally {
      setSubmittingAssignment(false);
    }
  }

  async function toggleLessonComplete(advance?: "next" | "finish") {
    if (!activeLesson || Date.now() - lastExplicitToggle.current < 450 || progressRequest.current) return;
    lastExplicitToggle.current = Date.now();
    const completing = !activeLesson.isCompleted;
    if (await updateCompletion(activeLesson.id, completing) && completing && advance === "next" && nextLessonId) {
      await selectLesson(nextLessonId);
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
  const gatedCompletion = activeLesson?.lessonType === "QUIZ" || activeLesson?.lessonType === "ASSIGNMENT";
  const canTrack = !!session && (course.canViewContent || !!activeLesson?.isPreview);
  const certCode = justEarnedCert || course.certificate?.code || null;

  return (
    <div className="mx-auto w-full max-w-[1440px] overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {activeLesson && session?.user?.id && <LearningActivity />}
      {/* Top Cinema Player Bar */}
      <header className="flex max-w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141210] px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3 sm:gap-4">
          <Link
            href={activePath ? `/lms/paths/${activePath.slug}` : `/lms/courses/${course.slug}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-text-muted hover:border-orange/40 hover:text-cream transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="max-w-[110px] truncate sm:max-w-none">
              {activePath ? activePath.title : "Overview"}
            </span>
          </Link>
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-text-muted">
              {activePath ? (
                <>
                  <Link href={`/lms/paths/${activePath.slug}`} className="text-orange hover:underline truncate max-w-[140px]">
                    {activePath.title}
                  </Link>
                  <span className="opacity-40">&gt;</span>
                </>
              ) : (
                <>
                  <Link href="/lms" className="text-orange hover:underline">
                    LMS
                  </Link>
                  <span className="opacity-40">&gt;</span>
                </>
              )}
              <Link href={`/lms/courses/${course.slug}${pathQuery}`} className="hover:text-cream truncate max-w-[160px]">
                {course.title}
              </Link>
              {activeLesson && (
                <>
                  <span className="opacity-40 hidden sm:inline">&gt;</span>
                  <span className="text-cream truncate max-w-[180px] hidden sm:inline">{activeLesson.title}</span>
                </>
              )}
            </nav>
            <h1 ref={lessonHeading} tabIndex={-1} className="truncate font-serif text-xl font-medium leading-snug text-cream sm:text-2xl">
              {activeLesson ? activeLesson.title : course.title}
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
            aria-expanded={sidebarOpen}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-white/[0.02] px-3.5 py-1.5 text-xs font-medium text-text-muted hover:border-cream/30 hover:text-cream transition-colors cursor-pointer"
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
          <MobileCurriculum title="Course curriculum">{(close) => <LmsModuleCurriculum courseId={course.id} modules={modules} activeLessonId={currentLessonId} mode="player" onSelectLesson={(id) => { close(); void selectLesson(id); }} />}</MobileCurriculum>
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

      {/* Certificate / Path Completion Celebration Banner */}
      {(justEarnedCert || (course.progressPct === 100 && activePath)) && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-emerald-300 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-200">
                Course Completed! {justEarnedCert ? "Your Certificate of Completion is ready." : "All lessons finished."}
              </p>
              {justEarnedCert && (
                <p className="text-xs text-emerald-300/80">
                  Verification Code: {justEarnedCert}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {activePath && (
              <Link
                href={`/lms/paths/${activePath.slug}`}
                className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
              >
                Return to Path &amp; Next Course
              </Link>
            )}
            {justEarnedCert && (
              <Link
                href={`/lms/certificates/${justEarnedCert}`}
                className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-emerald-200 hover:bg-emerald-500/25"
              >
                Open Certificate
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Split-Pane Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Main Lesson Stage */}
        <div className={`min-w-0 space-y-6 ${sidebarOpen ? "lg:col-span-8 xl:col-span-9" : "lg:col-span-12"}`}>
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
              {(videoFailed || (activeLesson.lessonType === "VIDEO" && !video)) ? (
                <div className="grid aspect-video place-content-center gap-4 rounded-2xl border border-cream/20 bg-black-raised p-5 text-center" role="status">
                  <p className="font-serif text-2xl text-cream">Video unavailable</p>
                  <p className="text-sm text-text-muted">The reading and resources for this lesson are below.</p>
                  {video?.kind === "file" && <button type="button" className="mx-auto rounded-full border border-cream/20 px-4 py-2 text-sm text-cream hover:bg-cream/10" onClick={() => { restoredForLessonRef.current = null; setVideoFailed(false); }}>Retry video</button>}
                </div>
              ) : video && (
                <div ref={videoStageRef} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black shadow-2xl">
                  {video.kind === "embed" ? (
                    <div className="aspect-video">
                      <iframe
                        src={video.src}
                        title={activeLesson.title}
                        loading="lazy"
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : video.kind === "file" ? (
                    <div>
                      <video
                        ref={videoRef}
                        key={activeLesson.id}
                        src={video.src}
                        controls
                        preload="metadata"
                        playsInline
                        onLoadedMetadata={(event) => {
                          event.currentTarget.playbackRate = playbackRate;
                          restorePlayback(event.currentTarget);
                        }}
                        onError={() => setVideoFailed(true)}
                        onSeeked={(event) => saveVideoPosition(activeLesson.id, event.currentTarget.currentTime)}
                        onTimeUpdate={(e) => {
                          const el = e.currentTarget;
                          setCurrentVideoSec(el.currentTime);
                          const nowSec = Math.floor(el.currentTime);
                          if (Math.abs(nowSec - lastSavedSecRef.current) >= 3) {
                            lastSavedSecRef.current = nowSec;
                            saveVideoPosition(activeLesson.id, el.currentTime);
                          }
                          if (
                            el.duration > 0 &&
                            el.currentTime / el.duration >= 0.9 &&
                            !activeLesson.isCompleted &&
                            canTrack &&
                            !autoCompletingRef.current
                          ) {
                            autoCompletingRef.current = true;
                            markLessonCompleteNow(activeLesson.id, Math.floor(el.currentTime));
                          }
                        }}
                        onPause={(e) => {
                          saveVideoPosition(activeLesson.id, e.currentTarget.currentTime);
                        }}
                        onEnded={(e) => {
                          saveVideoPosition(activeLesson.id, e.currentTarget.duration || e.currentTarget.currentTime);
                          if (!activeLesson.isCompleted && canTrack && !autoCompletingRef.current) {
                            autoCompletingRef.current = true;
                            markLessonCompleteNow(activeLesson.id, Math.floor(e.currentTarget.duration || e.currentTarget.currentTime));
                          }
                          if (nextLessonId) {
                            setAutoAdvanceSec(5);
                          }
                        }}
                        className="aspect-video w-full"
                      >
                        {captionsSrc && <track kind="captions" src={captionsSrc} srcLang="en" label="English" default={captionsOn} />}
                      </video>

                      {/* Video Toolbar: Speed, Captions, Fullscreen, Shortcuts */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#141210] px-4 py-2 text-xs text-text-muted">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider">Speed</span>
                            <select
                              aria-label="Playback speed"
                              value={playbackRate}
                              onChange={(e) => {
                                const rate = Number(e.target.value);
                                setPlaybackRate(rate);
                                if (videoRef.current) videoRef.current.playbackRate = rate;
                              }}
                              className="rounded-lg border border-white/10 bg-[#0C0B0A] px-2 py-1 text-xs text-cream focus:border-orange focus:outline-none"
                            >
                              {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                                <option key={r} value={r}>
                                  {r}x
                                </option>
                              ))}
                            </select>
                          </label>
                          <button
                            type="button"
                            onClick={() => setCaptionsOn((v) => !v)}
                            aria-pressed={captionsOn}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              captionsOn
                                ? "border-orange/50 bg-orange/15 text-orange"
                                : "border-white/10 bg-[#0C0B0A] text-text-muted hover:text-cream"
                            }`}
                          >
                            <Subtitles className="h-3.5 w-3.5" />
                            CC
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const target = videoRef.current || videoStageRef.current;
                              if (target && target.requestFullscreen) {
                                target.requestFullscreen().catch(() => {});
                              }
                            }}
                            aria-label="Fullscreen video"
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0C0B0A] px-2.5 py-1 text-[11px] font-semibold text-text-muted hover:text-cream cursor-pointer"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                            Fullscreen
                          </button>
                        </div>
                        <span className="hidden sm:inline text-[10px] text-text-muted/70">
                          Shortcuts: Space play/pause · [ / ] prev/next · M complete · C captions
                        </span>
                      </div>

                      {autoAdvanceSec !== null && nextLessonId && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-orange/30 bg-orange/10 px-4 py-2.5 text-xs text-cream">
                          <span>Advancing to next lesson in {autoAdvanceSec}s…</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setAutoAdvanceSec(null)}
                              className="rounded-full border border-cream/25 px-3 py-1 text-[11px] font-semibold text-cream hover:bg-cream/10 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAutoAdvanceSec(null);
                                selectLesson(nextLessonId);
                              }}
                              className="rounded-full bg-orange px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Next Now
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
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

                    {canTrack && (!gatedCompletion || activeLesson.isCompleted) && (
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
                        disabled={savingProgress || switching || (gatedCompletion && !activeLesson.isCompleted)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] disabled:opacity-50 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] cursor-pointer"
                      >
                        {canTrack && !gatedCompletion && !activeLesson.isCompleted ? "Complete & Next" : "Next Lesson"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      canTrack &&
                      !gatedCompletion &&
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
                {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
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
              <section className="max-w-full overflow-x-hidden space-y-5 rounded-2xl border border-white/[0.08] bg-[#141210] p-4 sm:p-7">
                <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] pb-4" role="tablist">
                  {(
                    [
                      ["overview", "Overview", BookOpen],
                      ["notes", "Notes", StickyNote],
                      ["resources", `Resources (${activeLesson.resources.length})`, FolderDown],
                      ...(activeLesson.lessonType === "ASSIGNMENT" || activeLesson.assignmentPrompt
                        ? [["assignment", "Assignment", ClipboardCheck] as const]
                        : []),
                      ["quiz", "Quiz", HelpCircle],
                      ["qa", "Q&A", MessageSquare],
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
                    {/* Article Table of Contents */}
                    <nav aria-label="Lesson sections" className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-[#0E0D0C] px-3.5 py-2.5 text-[11px]">
                      <span className="font-semibold uppercase tracking-widest text-text-muted mr-1">Contents:</span>
                      {activeLesson.objective && (
                        <a href="#lesson-objective" className="rounded-full bg-white/[0.04] px-2.5 py-0.5 text-cream hover:text-orange">Objective</a>
                      )}
                      <a href="#lesson-reading" className="rounded-full bg-white/[0.04] px-2.5 py-0.5 text-cream hover:text-orange">Reading</a>
                      {activeLesson.codeExample && (
                        <a href="#lesson-code" className="rounded-full bg-white/[0.04] px-2.5 py-0.5 text-cream hover:text-orange">Code</a>
                      )}
                      {(activeLesson.keyTakeaways.length > 0 || activeLesson.commonMistakes.length > 0) && (
                        <a href="#lesson-takeaways" className="rounded-full bg-white/[0.04] px-2.5 py-0.5 text-cream hover:text-orange">Takeaways</a>
                      )}
                    </nav>

                    {activeLesson.objective && (
                      <div id="lesson-objective" className="rounded-xl border border-orange/25 bg-orange/5 p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-orange">
                          Lesson Objective
                        </p>
                        <p className="mt-1 text-sm text-cream">{activeLesson.objective}</p>
                      </div>
                    )}

                    <div id="lesson-reading" className="rounded-2xl border border-white/[0.07] bg-[#0E0D0C] p-5 sm:p-7">
                      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-text-muted">
                        <FileText className="h-3.5 w-3.5 text-orange" />
                        <span>Lesson Reading Notes</span>
                      </div>
                      <div className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-text">
                        {activeLesson.content}
                      </div>
                    </div>

                    {activeLesson.codeExample && (
                      <div id="lesson-code" className="space-y-2">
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
                      <div id="lesson-takeaways" className="grid gap-4 sm:grid-cols-2">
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
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5 text-xs">
                              <span className="font-semibold text-cream">{previewResource.title}</span>
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#141210] px-2 py-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                                    className="px-1.5 text-text-muted hover:text-cream cursor-pointer"
                                    aria-label="Previous page"
                                  >
                                    Prev
                                  </button>
                                  <span className="text-[11px] tabular-nums text-cream">Page {pdfPage}</span>
                                  <button
                                    type="button"
                                    onClick={() => setPdfPage((p) => p + 1)}
                                    className="px-1.5 text-text-muted hover:text-cream cursor-pointer"
                                    aria-label="Next page"
                                  >
                                    Next
                                  </button>
                                </div>
                                <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#141210] px-2 py-0.5">
                                  <button
                                    type="button"
                                    onClick={() => setPdfZoom((z) => Math.max(50, z - 25))}
                                    aria-label="Zoom out"
                                    className="p-0.5 text-text-muted hover:text-cream cursor-pointer"
                                  >
                                    <ZoomOut className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="text-[11px] tabular-nums text-cream">{pdfZoom}%</span>
                                  <button
                                    type="button"
                                    onClick={() => setPdfZoom((z) => Math.min(200, z + 25))}
                                    aria-label="Zoom in"
                                    className="p-0.5 text-text-muted hover:text-cream cursor-pointer"
                                  >
                                    <ZoomIn className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <a
                                  href={previewResource.url}
                                  download
                                  className="inline-flex items-center gap-1 rounded-full border border-cream/20 px-2.5 py-0.5 text-[11px] font-semibold text-cream hover:bg-cream/10"
                                >
                                  <Download className="h-3 w-3" />
                                  Download
                                </a>
                                <a
                                  href={previewResource.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-orange hover:underline"
                                >
                                  Open <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            </div>
                            <LmsResourceFrame title={previewResource.title} src={`${previewResource.url}#page=${pdfPage}&zoom=${pdfZoom}`} />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {tab === "assignment" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="font-serif text-xl text-cream">Lesson Assignment</h3>
                      <p className="text-xs text-text-muted">Submit your solution below. Submitting marks this lesson complete.</p>
                    </div>
                    {activeLesson.assignmentPrompt && (
                      <div className="rounded-xl border border-orange/25 bg-orange/5 p-4 text-sm whitespace-pre-wrap text-cream leading-relaxed">
                        {activeLesson.assignmentPrompt}
                      </div>
                    )}
                    {!session ? (
                      <div className="rounded-2xl border border-white/[0.08] bg-[#0E0D0C] p-6 text-center text-sm text-text-muted">
                        Sign in to submit your assignment and record completion.
                      </div>
                    ) : (
                      <form onSubmit={handleAssignmentSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                            Your Solution / Notes
                          </label>
                          <textarea
                            rows={5}
                            required
                            value={assignmentText}
                            onChange={(e) => setAssignmentText(e.target.value)}
                            placeholder="Describe your implementation or paste your Python pipeline..."
                            className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-3 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
                            Repository or Gist URL (optional)
                          </label>
                          <input
                            type="url"
                            value={assignmentRepo}
                            onChange={(e) => setAssignmentRepo(e.target.value)}
                            placeholder="https://github.com/..."
                            className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <button
                            type="submit"
                            disabled={submittingAssignment || assignmentText.trim().length < 10}
                            className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-40 cursor-pointer"
                          >
                            {submittingAssignment ? "Submitting..." : activeLesson.assignmentSubmission ? "Update Submission" : "Submit Assignment"}
                          </button>
                          {assignmentSavedMsg && (
                            <span className="text-xs font-medium text-emerald-300">{assignmentSavedMsg}</span>
                          )}
                        </div>
                      </form>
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
                    currentVideoSec={video?.kind === "file" ? currentVideoSec : undefined}
                    onSeekTo={
                      video?.kind === "file"
                        ? (sec) => {
                            if (videoRef.current) {
                              videoRef.current.currentTime = sec;
                              videoRef.current.play().catch(() => {});
                            }
                          }
                        : undefined
                    }
                  />
                )}

                {tab === "quiz" && (
                  <LmsLessonQuiz
                    key={activeLesson.id}
                    lessonId={activeLesson.id}
                    signedIn={!!session}
                    onPassed={() => {
                      if (!activeLesson.isCompleted && canTrack) {
                        markLessonCompleteNow(activeLesson.id);
                      }
                    }}
                  />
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

        {/* Right: Collapsible Curriculum Sidebar (Desktop) & Bottom Sheet (Mobile) */}
        {sidebarOpen && (
          <>
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 rounded-2xl border border-white/[0.08] bg-[#141210] p-4 space-y-4">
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

          </>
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
