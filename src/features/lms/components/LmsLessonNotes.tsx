"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Plus, StickyNote, Trash2, Clock } from "lucide-react";
import { LMS_ROUTES } from "../routes";
import type { LmsNoteItem } from "../types";

function formatTimestamp(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LmsLessonNotes({
  lessonId,
  lessonTitle,
  signedIn,
  currentVideoSec,
  onSeekTo,
}: {
  lessonId: string;
  lessonTitle: string;
  signedIn: boolean;
  currentVideoSec?: number;
  onSeekTo?: (sec: number) => void;
}) {
  const [notes, setNotes] = useState<LmsNoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [timestampInput, setTimestampInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!signedIn) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(LMS_ROUTES.notes(lessonId));
      if (res.ok) {
        const data = await res.json();
        setNotes(data.notes || []);
      }
    } finally {
      setLoading(false);
    }
  }, [lessonId, signedIn]);

  useEffect(() => {
    load();
  }, [load]);

  function parseTimestampSec(raw: string): number | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^\d+$/.test(trimmed)) return Number(trimmed);
    const match = /^(\d+):(\d{1,2})$/.exec(trimmed);
    if (match) return Number(match[1]) * 60 + Number(match[2]);
    return null;
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const timestampSec = parseTimestampSec(timestampInput);
      const res = await fetch(LMS_ROUTES.notes(lessonId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), timestampSec }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not save note");
        return;
      }
      setNotes((prev) => [data.note, ...prev]);
      setContent("");
      setTimestampInput("");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(noteId: string) {
    const res = await fetch(LMS_ROUTES.noteDetail(lessonId, noteId), { method: "DELETE" });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  }

  function exportMarkdown() {
    const lines = [
      `# Notes: ${lessonTitle}`,
      "",
      ...notes.map((n) => {
        const ts = n.timestampSec !== null ? `**[${formatTimestamp(n.timestampSec)}]** ` : "";
        return `- ${ts}${n.content}`;
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${lessonTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!signedIn) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#141210] p-6 text-center text-sm text-text-muted">
        Sign in to capture private timestamped notes while you learn.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-cream">Personal Lesson Notes</h3>
          <p className="text-xs text-text-muted">Private to your account · optionally tag a video timestamp (e.g. 04:20)</p>
        </div>
        {notes.length > 0 && (
          <button
            type="button"
            onClick={exportMarkdown}
            className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 bg-white/[0.02] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export Markdown
          </button>
        )}
      </div>

      <form onSubmit={addNote} className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#141210] p-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
          placeholder="Capture a key insight, command, or question to revisit..."
          className="w-full rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-4 py-2.5 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none focus:ring-1 focus:ring-orange/30"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-text-muted" />
            <input
              type="text"
              value={timestampInput}
              onChange={(e) => setTimestampInput(e.target.value)}
              placeholder="Timestamp (e.g. 03:45)"
              className="w-40 rounded-xl border border-white/[0.12] bg-[#0E0D0C] px-3 py-1.5 text-xs text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none"
            />
            {currentVideoSec !== undefined && (
              <button
                type="button"
                onClick={() => setTimestampInput(formatTimestamp(Math.floor(currentVideoSec)))}
                className="rounded-full border border-orange/30 bg-orange/10 px-2.5 py-1 text-[10px] font-semibold text-orange hover:bg-orange/20 cursor-pointer"
              >
                Use {formatTimestamp(Math.floor(currentVideoSec))}
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={saving || !content.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[0_8px_24px_-8px_rgba(249,115,22,0.45)] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Note"}
          </button>
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
      </form>

      {loading ? (
        <p className="text-xs text-text-muted">Loading your notes...</p>
      ) : notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/[0.1] p-8 text-center text-sm text-text-muted">
          <StickyNote className="mx-auto mb-2 h-6 w-6 text-orange/70" />
          No notes for this lesson yet.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {notes.map((n) => (
            <li
              key={n.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#141210] p-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {n.timestampSec !== null && (
                    onSeekTo ? (
                      <button
                        type="button"
                        onClick={() => onSeekTo(n.timestampSec!)}
                        title="Jump to timestamp"
                        className="rounded-full border border-orange/30 bg-orange/10 px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-orange hover:bg-orange/20 cursor-pointer"
                      >
                        {formatTimestamp(n.timestampSec)}
                      </button>
                    ) : (
                      <span className="rounded-full border border-orange/30 bg-orange/10 px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-orange">
                        {formatTimestamp(n.timestampSec)}
                      </span>
                    )
                  )}
                  <span className="text-[11px] text-text-muted">
                    {new Date(n.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">{n.content}</p>
              </div>
              <button
                type="button"
                onClick={() => deleteNote(n.id)}
                aria-label="Delete note"
                className="rounded-lg p-1.5 text-text-muted hover:bg-white/[0.05] hover:text-red-400 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
