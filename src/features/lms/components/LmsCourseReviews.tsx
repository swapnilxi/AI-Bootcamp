"use client";

import React, { useState } from "react";
import { Star, Send } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { LMS_ROUTES } from "../routes";
import type { LmsReviewItem } from "../types";

export function LmsCourseReviews({
  courseId,
  initialReviews,
  initialUserReview,
  canReview,
}: {
  courseId: string;
  initialReviews: LmsReviewItem[];
  initialUserReview: LmsReviewItem | null;
  canReview: boolean;
}) {
  const [reviews, setReviews] = useState<LmsReviewItem[]>(initialReviews);
  const [rating, setRating] = useState<number>(initialUserReview?.rating ?? 5);
  const [title, setTitle] = useState(initialUserReview?.title ?? "");
  const [comment, setComment] = useState(initialUserReview?.comment ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const count = reviews.length;
  const avg = count > 0 ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / count) * 10) / 10 : 0;

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const res = await fetch(LMS_ROUTES.reviews(courseId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, title: title.trim() || undefined, comment: comment.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not submit review");
        return;
      }
      setReviews((prev) => {
        const filtered = prev.filter((r) => r.userId !== data.review.userId);
        return [data.review, ...filtered];
      });
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 rounded-2xl border border-white/[0.08] bg-[#141210] p-6 sm:grid-cols-12 sm:items-center">
        <div className="sm:col-span-4 text-center sm:border-r sm:border-white/[0.08] sm:pr-6">
          <p className="font-serif text-5xl text-cream tabular-nums">{count > 0 ? avg.toFixed(1) : "—"}</p>
          <div className="mt-2 flex items-center justify-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-4 w-4 ${
                  n <= Math.round(avg) ? "fill-orange text-orange" : "text-text-muted/30"
                }`}
              />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-text-muted">
            {count} {count === 1 ? "learner review" : "learner reviews"}
          </p>
        </div>

        <div className="sm:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const matching = reviews.filter((r) => r.rating === stars).length;
            const pct = count > 0 ? Math.round((matching / count) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-10 text-text-muted tabular-nums">{stars} star</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-orange transition-[width] duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-9 text-right text-text-muted tabular-nums">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>

      {canReview && (
        <form onSubmit={submitReview} className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
              {initialUserReview ? "Update your rating" : "Rate this course"}
            </p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 transition-colors ${
                      n <= rating ? "fill-orange text-orange" : "text-text-muted/40 hover:text-orange/70"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline (optional)"
            className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
          />
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="What did you build or learn, and who is this course best for?"
            className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-emerald-300">{savedNotice ? "Review saved." : error ? <span className="text-red-400">{error}</span> : null}</span>
            <button
              type="submit"
              disabled={saving || comment.trim().length < 5}
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {saving ? "Publishing..." : "Publish Review"}
            </button>
          </div>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="py-4 text-center text-sm text-text-muted">No reviews yet. Be the first enrolled learner to leave feedback.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <div key={r.id} className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#141210] p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={r.userName} src={r.userAvatar} size="sm" radius="full" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-cream">{r.userName || "Learner"}</p>
                    <p className="text-[11px] text-text-muted">
                      {new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${
                        n <= r.rating ? "fill-orange text-orange" : "text-text-muted/25"
                      }`}
                    />
                  ))}
                </div>
              </div>
              {r.title && <h4 className="text-sm font-semibold text-cream">{r.title}</h4>}
              <p className="text-sm leading-relaxed text-text-muted">{r.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
