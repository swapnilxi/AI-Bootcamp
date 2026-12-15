"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageSquare, Pin, Send, ThumbsUp, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { LMS_ROUTES } from "../routes";
import type { LmsDiscussionItem } from "../types";

export function LmsLessonDiscussions({
  courseId,
  lessonId,
  signedIn,
  canModerate,
  currentUserId,
}: {
  courseId: string;
  lessonId: string;
  signedIn: boolean;
  canModerate: boolean;
  currentUserId?: string | null;
}) {
  const [threads, setThreads] = useState<LmsDiscussionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "answered" | "open">("all");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(LMS_ROUTES.discussions(lessonId));
      if (res.ok) {
        const data = await res.json();
        setThreads(data.discussions || []);
      }
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    load();
  }, [load]);

  async function postThread(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setPosting(true);
    setError(null);
    try {
      const res = await fetch(LMS_ROUTES.discussions(lessonId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          title: title.trim() || undefined,
          body: body.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not post question");
        return;
      }
      setThreads((prev) => [data.discussion, ...prev]);
      setTitle("");
      setBody("");
    } finally {
      setPosting(false);
    }
  }

  async function postReply(parentId: string) {
    if (!replyBody.trim()) return;
    const res = await fetch(LMS_ROUTES.discussions(lessonId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, parentId, body: replyBody.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.discussion) {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === parentId
            ? {
                ...t,
                replies: [
                  ...t.replies,
                  {
                    id: data.discussion.id,
                    userId: data.discussion.userId,
                    userName: data.discussion.userName,
                    userAvatar: data.discussion.userAvatar,
                    userRole: data.discussion.userRole,
                    body: data.discussion.body,
                    createdAt: data.discussion.createdAt,
                  },
                ],
              }
            : t
        )
      );
      setReplyBody("");
      setReplyOpenId(null);
    }
  }

  async function runAction(discussionId: string, action: "upvote" | "markAnswered" | "pin") {
    const res = await fetch(LMS_ROUTES.discussionAction(discussionId), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return;
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== discussionId) return t;
        if (action === "upvote") {
          return { ...t, hasUpvoted: data.upvoted, upvoteCount: data.upvoteCount };
        }
        if (action === "markAnswered") return { ...t, isAnswered: data.isAnswered };
        if (action === "pin") return { ...t, isPinned: data.isPinned };
        return t;
      })
    );
  }

  async function deleteThread(discussionId: string) {
    const res = await fetch(LMS_ROUTES.discussionAction(discussionId), { method: "DELETE" });
    if (res.ok) {
      setThreads((prev) => prev.filter((t) => t.id !== discussionId));
    }
  }

  const visibleThreads = threads.filter((t) => {
    if (filter === "answered") return t.isAnswered;
    if (filter === "open") return !t.isAnswered;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-cream">Lesson Q&amp;A</h3>
          <p className="text-xs text-text-muted">Ask questions, share solutions, and discuss with peers and instructors.</p>
        </div>
        <div className="flex items-center gap-1.5">
          {(["all", "open", "answered"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                filter === key
                  ? "bg-orange text-white shadow-md shadow-orange/20"
                  : "border border-white/[0.1] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
              }`}
            >
              {key === "all" ? "All" : key === "open" ? "Unanswered" : "Answered"}
            </button>
          ))}
        </div>
      </div>

      {signedIn ? (
        <form onSubmit={postThread} className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#141210] p-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Question headline (optional)"
            className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder="Describe what you're trying or where you got stuck..."
            className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            {error ? <p className="text-xs text-red-400">{error}</p> : <span />}
            <button
              type="submit"
              disabled={posting || !body.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {posting ? "Posting..." : "Ask Question"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-4 text-center text-xs text-text-muted">
          Sign in and enroll to ask questions or upvote answers.
        </div>
      )}

      {loading ? (
        <p className="text-xs text-text-muted">Loading discussions...</p>
      ) : visibleThreads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.1] p-8 text-center text-sm text-text-muted">
          <MessageSquare className="mx-auto mb-2 h-6 w-6 text-orange/70" />
          No questions in this view yet. Start the discussion!
        </div>
      ) : (
        <div className="space-y-3">
          {visibleThreads.map((t) => (
            <div
              key={t.id}
              className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#141210] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={t.userName} src={t.userAvatar} size="sm" radius="full" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-cream">
                        {t.userName || "Learner"}
                      </span>
                      {(t.userRole === "INSTRUCTOR" || t.userRole === "ADMIN" || t.userRole === "SUPER_ADMIN") && (
                        <span className="rounded-full border border-orange/30 bg-orange/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-orange">
                          Instructor
                        </span>
                      )}
                      {t.isPinned && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-cream/25 bg-cream/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-cream">
                          <Pin className="h-2.5 w-2.5" /> Pinned
                        </span>
                      )}
                      {t.isAnswered && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-emerald-300">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Answered
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-text-muted">
                      {new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {signedIn && (
                    <button
                      type="button"
                      onClick={() => runAction(t.id, "upvote")}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                        t.hasUpvoted
                          ? "border-orange/40 bg-orange/15 text-orange"
                          : "border-white/10 text-text-muted hover:text-cream"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span className="tabular-nums">{t.upvoteCount}</span>
                    </button>
                  )}
                  {(canModerate || t.userId === currentUserId) && (
                    <button
                      type="button"
                      onClick={() => runAction(t.id, "markAnswered")}
                      className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-text-muted hover:text-emerald-300 cursor-pointer"
                    >
                      {t.isAnswered ? "Reopen" : "Mark answered"}
                    </button>
                  )}
                  {canModerate && (
                    <button
                      type="button"
                      onClick={() => runAction(t.id, "pin")}
                      className="rounded-full border border-white/10 p-1.5 text-text-muted hover:text-orange cursor-pointer"
                      title={t.isPinned ? "Unpin" : "Pin"}
                    >
                      <Pin className="h-3 w-3" />
                    </button>
                  )}
                  {(canModerate || t.userId === currentUserId) && (
                    <button
                      type="button"
                      onClick={() => deleteThread(t.id)}
                      className="rounded-full border border-white/10 p-1.5 text-text-muted hover:text-red-400 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {t.title && <h4 className="text-sm font-semibold text-cream">{t.title}</h4>}
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">{t.body}</p>

              {/* Replies */}
              {t.replies.length > 0 && (
                <div className="space-y-2.5 border-l-2 border-white/[0.08] pl-4 pt-1">
                  {t.replies.map((r) => (
                    <div key={r.id} className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-cream">{r.userName || "Member"}</span>
                        {(r.userRole === "INSTRUCTOR" || r.userRole === "ADMIN" || r.userRole === "SUPER_ADMIN") && (
                          <span className="rounded-full border border-orange/30 bg-orange/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-orange">
                            Instructor
                          </span>
                        )}
                        <span className="text-[11px] text-text-muted">
                          {new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-text-muted">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {signedIn && (
                <div>
                  {replyOpenId === t.id ? (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Write a helpful reply..."
                        className="flex-1 rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-3 py-2 text-xs text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => postReply(t.id)}
                        className="rounded-full bg-orange px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplyOpenId(null);
                          setReplyBody("");
                        }}
                        className="rounded-full border border-white/10 px-3 py-1.5 text-xs text-text-muted cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReplyOpenId(t.id)}
                      className="text-xs font-semibold text-orange hover:underline cursor-pointer"
                    >
                      Reply ({t.replies.length})
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
