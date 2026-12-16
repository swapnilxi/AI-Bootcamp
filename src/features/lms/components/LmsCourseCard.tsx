"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Layers,
  Lock,
  PlayCircle,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { DifficultyPill, MetaPill, ProgressBar } from "@/components/learning/primitives";
import { PasswordUnlockModal } from "@/features/courses";
import { LMS_ROUTES } from "../routes";
import type { LmsCourseCardData } from "../types";

export function LmsCourseCard({
  course,
  onEnrolled,
}: {
  course: LmsCourseCardData;
  onEnrolled?: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"enroll" | "checkout" | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFree = course.price === 0;
  const priceLabel = isFree ? "Free" : `$${course.price.toFixed(course.price % 1 === 0 ? 0 : 2)}`;

  async function startCheckout() {
    setBusy("checkout");
    setError(null);
    try {
      const res = await fetch(LMS_ROUTES.checkout(course.id), { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push(`/login?callbackUrl=/lms/courses/${course.id}`);
        return;
      }
      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || "Could not start checkout");
        return;
      }
      window.location.href = data.checkoutUrl;
    } finally {
      setBusy(null);
    }
  }

  async function handleEnroll() {
    if (course.isPasswordProtected) {
      setUnlockOpen(true);
      return;
    }
    setBusy("enroll");
    setError(null);
    try {
      const res = await fetch(LMS_ROUTES.enroll(course.id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push(`/login?callbackUrl=/lms/courses/${course.id}`);
        return;
      }
      if (res.status === 402 || data.requiresPayment) {
        await startCheckout();
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not enroll");
        return;
      }
      onEnrolled?.();
      router.push(`/lms/courses/${course.slug || course.id}`);
    } finally {
      setBusy(null);
    }
  }

  const playerHref = course.lastLessonId
    ? `/lms/courses/${course.slug || course.id}/learn/${course.lastLessonId}`
    : `/lms/courses/${course.slug || course.id}`;

  return (
    <>
      <article className="editorial-card glow-tl group flex h-full flex-col rounded-2xl p-6 transition-colors hover:border-orange/45">
        {/* Top badges */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <DifficultyPill level={course.difficulty} />
          <MetaPill>{course.kind.replace(/_/g, " ")}</MetaPill>
          {course.certificateCode ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              <Award className="h-3 w-3" /> Certified
            </span>
          ) : course.isEnrolled ? (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Enrolled
            </span>
          ) : (
            <span className="ml-auto rounded-full border border-cream/20 bg-cream/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-cream">
              {priceLabel}
            </span>
          )}
        </div>

        {/* Title & Summary */}
        <Link href={`/lms/courses/${course.slug || course.id}`} className="block space-y-2">
          <h3 className="font-heading text-lg font-semibold tracking-tight leading-snug text-gold-metal group-hover:text-orange transition-colors">
            {course.title}
          </h3>
          <p className="line-clamp-2 text-sm leading-relaxed text-text-muted">{course.description}</p>
        </Link>

        {/* Rating + Meta */}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-text-muted">
          {course.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-cream font-medium tabular-nums">
              <Star className="h-3.5 w-3.5 fill-orange text-orange" />
              {course.ratingAvg.toFixed(1)}
              <span className="text-text-muted">({course.reviewCount})</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Layers className="h-3.5 w-3.5" />
            {course.moduleCount > 0 ? `${course.moduleCount} sections · ` : ""}
            {course.lessonCount} lessons
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            {course.estimatedHours}h
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Users className="h-3.5 w-3.5" />
            {course.enrollmentCount}
          </span>
        </div>

        {/* Instructor */}
        {course.instructor && (
          <div className="mt-4 flex items-center gap-2.5 border-t border-white/[0.06] pt-3">
            <Avatar name={course.instructor.name} src={course.instructor.avatarUrl} size="xs" radius="full" />
            <span className="truncate text-xs text-text-muted">
              {course.instructor.name || "AI Bootcamp Faculty"}
            </span>
            {course.isSubscriberOnly && (
              <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-orange">
                <Sparkles className="h-3 w-3" /> Pro
              </span>
            )}
            {course.isPasswordProtected && (
              <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                <Lock className="h-3 w-3" /> Key
              </span>
            )}
          </div>
        )}

        {/* Progress if enrolled */}
        {course.isEnrolled && course.lessonCount > 0 && (
          <div className="mt-4">
            <ProgressBar
              value={course.progressPct}
              label={`${course.completedLessons}/${course.lessonCount} lessons`}
            />
          </div>
        )}

        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2.5 pt-5">
          {course.isEnrolled || course.canManage ? (
            <Link
              href={playerHref}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] hover:-translate-y-0.5 transition-all"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              {course.progressPct === 100
                ? "Review"
                : course.completedLessons > 0
                ? "Resume"
                : "Start Learning"}
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleEnroll}
              disabled={busy !== null}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] hover:-translate-y-0.5 transition-all disabled:opacity-50 cursor-pointer"
            >
              {course.isPasswordProtected ? (
                <>
                  <KeyRound className="h-3.5 w-3.5" />
                  Unlock
                </>
              ) : isFree ? (
                <>
                  <PlayCircle className="h-3.5 w-3.5" />
                  {busy ? "Enrolling..." : "Enroll Free"}
                </>
              ) : (
                <>
                  <CreditCard className="h-3.5 w-3.5" />
                  {busy === "checkout" ? "Redirecting..." : `Enroll · ${priceLabel}`}
                </>
              )}
            </button>
          )}
          <Link
            href={`/lms/course/${course.id}`}
            className="rounded-full border border-cream/20 bg-white/[0.02] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10 transition-colors"
          >
            Open Player
          </Link>
        </div>
      </article>

      <PasswordUnlockModal
        courseId={course.id}
        classTitle={course.title}
        isOpen={unlockOpen}
        onClose={() => setUnlockOpen(false)}
        onUnlocked={() => {
          setUnlockOpen(false);
          onEnrolled?.();
          router.push(`/lms/course/${course.id}`);
        }}
      />
    </>
  );
}
