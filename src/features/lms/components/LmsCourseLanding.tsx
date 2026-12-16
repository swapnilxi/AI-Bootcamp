"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Layers,
  Megaphone,
  PlayCircle,
  Settings2,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { DifficultyPill, MetaPill, ProgressBar } from "@/components/learning/primitives";
import { PasswordUnlockModal } from "@/features/courses";
import { isSubscriberRole } from "@/lib/roles";
import { LMS_ROUTES } from "../routes";
import type { LmsCoursePlayerData } from "../types";
import { LmsModuleCurriculum } from "./LmsModuleCurriculum";
import { LmsCourseReviews } from "./LmsCourseReviews";

export function LmsCourseLanding({
  initialData,
  pathContext,
}: {
  initialData: LmsCoursePlayerData;
  pathContext?: { slug: string; title: string } | null;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const [data, setData] = useState(initialData);
  const [enrolling, setEnrolling] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { course, modules, reviews, announcements, userReview } = data;
  const activePath = pathContext;
  const pathQuery = activePath ? `?path=${encodeURIComponent(activePath.slug)}` : "";
  const firstLessonId =
    data.activeLesson?.id ||
    modules.flatMap((m) => m.lessons).find((l) => l.isAccessible)?.id ||
    modules.flatMap((m) => m.lessons)[0]?.id ||
    "start";
  const playerHref = `/lms/courses/${course.slug}/learn/${firstLessonId}${pathQuery}`;
  const isFree = course.price === 0;
  const isSubscriber = isSubscriberRole(session?.user?.role);
  const priceLabel = isFree ? "Free" : `$${course.price.toFixed(course.price % 1 === 0 ? 0 : 2)}`;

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
        setError(body.error || "Enrollment failed");
        return;
      }
      const refreshed = await fetch(LMS_ROUTES.player(course.id));
      if (refreshed.ok) {
        setData(await refreshed.json());
      }
      router.push(playerHref);
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
          <Link href="/lms" className="inline-flex items-center gap-1.5 hover:text-orange transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            LMS
          </Link>
          {activePath && (
            <>
              <span className="opacity-40">/</span>
              <Link href={`/lms/paths/${activePath.slug}`} className="hover:text-orange transition-colors">
                {activePath.title}
              </Link>
            </>
          )}
          <span className="opacity-40">/</span>
          <span className="text-cream truncate max-w-[220px] sm:max-w-none">{course.title}</span>
        </nav>
        {course.canManage && (
          <div className="flex items-center gap-2">
            <Link
              href={`/lms/studio/${course.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-orange/35 bg-orange/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-orange hover:bg-orange/15"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Course Studio
            </Link>
            <Link
              href={`/courses/${course.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-white/[0.02] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10"
            >
              Edit Details
            </Link>
          </div>
        )}
      </div>

      {/* Hero + Sticky Purchase / Progress Sidebar */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Course Hero & Overview */}
        <div className="space-y-8 lg:col-span-8">
          <div className="relative overflow-hidden rounded-3xl border border-cream/15 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-7 sm:p-10">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)]" />
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <DifficultyPill level={course.difficulty} />
                <MetaPill>{course.kind.replace(/_/g, " ")}</MetaPill>
                {course.pathTitle && (
                  <Link
                    href={`/paths/${course.pathSlug}`}
                    className="rounded-full border border-orange/30 bg-orange/10 px-3 py-1 text-[11px] font-semibold text-orange hover:bg-orange/15"
                  >
                    {course.pathTitle}
                  </Link>
                )}
              </div>

              <h1 className="font-serif text-3xl font-normal leading-tight text-cream sm:text-5xl">
                {course.title}
              </h1>
              <p className="text-base leading-relaxed text-text-muted sm:text-lg">
                {course.description}
              </p>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-text-muted">
                {course.reviewCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-cream tabular-nums">
                    <Star className="h-4 w-4 fill-orange text-orange" />
                    {course.ratingAvg.toFixed(1)} ({course.reviewCount} reviews)
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users className="h-4 w-4 text-orange" />
                  {course.enrollmentCount} enrolled
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Layers className="h-4 w-4 text-orange" />
                  {modules.length} sections · {course.totalLessons} lessons
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="h-4 w-4 text-orange" />
                  {course.estimatedHours} hours
                </span>
              </div>

              {course.instructor && (
                <Link
                  href={`/instructors/${course.instructor.id}`}
                  className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] px-4 py-2.5 hover:border-orange/40 transition-colors"
                >
                  <Avatar name={course.instructor.name} src={course.instructor.avatarUrl} size="sm" radius="full" />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted">Instructor</p>
                    <p className="text-sm font-medium text-cream">{course.instructor.name || "AI Bootcamp Faculty"}</p>
                  </div>
                </Link>
              )}
            </div>
          </div>

          {/* What you'll learn */}
          {course.objectives.length > 0 && (
            <section className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 sm:p-8 space-y-4">
              <h2 className="font-serif text-2xl text-cream">What you&apos;ll learn</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {course.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-text">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Technologies & Prerequisites */}
          {(course.technologies.length > 0 || course.prerequisites.length > 0) && (
            <section className="grid gap-4 sm:grid-cols-2">
              {course.technologies.length > 0 && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">Stack &amp; Tools</p>
                  <div className="flex flex-wrap gap-2">
                    {course.technologies.map((tech) => (
                      <MetaPill key={tech}>{tech}</MetaPill>
                    ))}
                  </div>
                </div>
              )}
              {course.prerequisites.length > 0 && (
                <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 space-y-3">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">Prerequisites</p>
                  <ul className="space-y-1.5 text-xs text-text-muted">
                    {course.prerequisites.map((pre) => (
                      <li key={pre}>• {pre}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Curriculum */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-3">
              <h2 className="font-serif text-2xl text-cream">Course Curriculum</h2>
              <span className="text-xs text-text-muted">
                {modules.length} sections · {course.totalLessons} lessons
              </span>
            </div>
            <LmsModuleCurriculum
              courseId={course.id}
              courseSlug={course.slug}
              pathSlug={activePath?.slug ?? null}
              modules={modules}
              mode="landing"
            />
          </section>

          {/* Announcements */}
          {announcements.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
                <Megaphone className="h-5 w-5 text-orange" />
                <h2 className="font-serif text-2xl text-cream">Instructor Announcements</h2>
              </div>
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="rounded-2xl border border-white/[0.08] bg-[#141210] p-5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold text-cream">{a.title}</h3>
                      <span className="text-[11px] text-text-muted">
                        {new Date(a.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-text-muted leading-relaxed">{a.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Reviews */}
          <section className="space-y-4">
            <div className="border-b border-white/[0.08] pb-3">
              <h2 className="font-serif text-2xl text-cream">Student Reviews</h2>
            </div>
            <LmsCourseReviews
              courseId={course.id}
              initialReviews={reviews}
              initialUserReview={userReview}
              canReview={course.isEnrolled || course.canManage}
            />
          </section>
        </div>

        {/* Right: Sticky Enrollment / Player Launch Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="relative overflow-hidden rounded-3xl border border-cream/20 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] p-6 space-y-5 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.9)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)]" />

            <div className="flex items-baseline justify-between">
              <span className="font-serif text-3xl text-cream">{priceLabel}</span>
              {course.isEnrolled && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Enrolled
                </span>
              )}
            </div>

            {course.isEnrolled && course.totalLessons > 0 && (
              <ProgressBar
                value={course.progressPct}
                label={`${course.completedLessons} of ${course.totalLessons} completed`}
              />
            )}

            {error && <p className="text-xs text-red-400">{error}</p>}

            {course.canViewContent ? (
              <div className="space-y-3">
                <Link
                  href={playerHref}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.5)] hover:-translate-y-0.5 transition-all"
                >
                  <PlayCircle className="h-4 w-4" />
                  {course.progressPct === 100
                    ? "Review in Player"
                    : course.lastLessonId || course.completedLessons > 0
                    ? "Continue Learning"
                    : "Start Course Player"}
                </Link>

                {course.certificate && (
                  <Link
                    href={`/lms/certificates/${course.certificate.code}`}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/15 transition-colors"
                  >
                    <Award className="h-4 w-4" />
                    View Certificate
                  </Link>
                )}
              </div>
            ) : course.isSubscriberOnly && !isSubscriber ? (
              <Link
                href="/dashboard/subscriber"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A]"
              >
                <Sparkles className="h-4 w-4" />
                Upgrade to Subscriber
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleEnroll}
                disabled={enrolling}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.5)] hover:-translate-y-0.5 transition-all disabled:opacity-50 cursor-pointer"
              >
                {course.isPasswordProtected ? (
                  <>
                    <KeyRound className="h-4 w-4" />
                    Unlock with Access Key
                  </>
                ) : isFree ? (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    {enrolling ? "Enrolling..." : "Enroll Free & Start"}
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" />
                    {enrolling ? "Redirecting..." : `Enroll Now · ${priceLabel}`}
                  </>
                )}
              </button>
            )}

            <div className="space-y-2.5 border-t border-white/[0.08] pt-4 text-xs text-text-muted">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-cream">This course includes</p>
              <p className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-orange" />
                {course.totalLessons} interactive &amp; video lessons
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-orange" />
                {course.estimatedHours} hours self-paced access
              </p>
              <p className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-orange" />
                AI Study Assistant &amp; mastery quizzes
              </p>
              <p className="flex items-center gap-2">
                <Award className="h-3.5 w-3.5 text-orange" />
                Verifiable Certificate of Completion
              </p>
            </div>
          </div>
        </aside>
      </div>

      <PasswordUnlockModal
        courseId={course.id}
        classTitle={course.title}
        isOpen={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onUnlocked={() => {
          setUnlockOpen(false);
          router.push(playerHref);
        }}
      />
    </div>
  );
}
