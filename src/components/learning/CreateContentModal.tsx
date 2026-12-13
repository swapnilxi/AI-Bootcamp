"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  ChevronDown,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FolderGit2,
  Compass,
  Sparkles,
} from "lucide-react";
import { simulationStore } from "@/lib/simulationStore";

// ─── Types ───────────────────────────────────────────────────────────────────

type ContentType = "project" | "path";
type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PRODUCTION";

const COMPANY_OPTIONS = [
  { value: "", label: "None (Independent Curriculum)" },
  { value: "Microsoft", label: "Microsoft (Enterprise Copilot & Azure RAG)" },
  { value: "Apple", label: "Apple (On-Device Apple Intelligence & visionOS)" },
  { value: "Google", label: "Google (Gemini & Vertex AI Platform)" },
  { value: "Meta", label: "Meta (Llama & Open-Source AI Architecture)" },
  { value: "Amazon", label: "Amazon (AWS Bedrock & Scaled Inference)" },
  { value: "OpenAI", label: "OpenAI (GPT-4o & Autonomous Function Agents)" },
  { value: "Anthropic", label: "Anthropic (Claude & Constitutional AI Systems)" },
  { value: "Stripe", label: "Stripe (Financial AI & Autonomous Billing)" },
  { value: "Startup", label: "Early-Stage Startup (0-to-1 Foundation Prototype)" },
];

const DIFFICULTIES: { value: Difficulty; label: string; desc: string }[] = [
  { value: "BEGINNER", label: "Beginner", desc: "One concept at a time, end-to-end delivery" },
  { value: "INTERMEDIATE", label: "Intermediate", desc: "Coordinated systems, measured accuracy" },
  { value: "ADVANCED", label: "Advanced", desc: "Distributed agents & failure resiliency" },
  { value: "PRODUCTION", label: "Production", desc: "Hardened deployment, evaluation & evals" },
];

// ─── Reusable Field & Select Components ───────────────────────────────────────

function FormLabel({
  children,
  required = false,
  hint,
}: {
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-1.5">
      <label className="text-[11px] font-semibold uppercase tracking-widest text-text-muted">
        {children} {required && <span className="text-orange">*</span>}
      </label>
      {hint && <span className="text-[11px] text-text-muted/60">{hint}</span>}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-white/[0.12] bg-[#141210] px-4 py-2.5 text-sm text-cream placeholder:text-text-muted/40 focus:border-orange focus:outline-none focus:ring-1 focus:ring-orange/30 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]";

// ─── Modal Dialog ─────────────────────────────────────────────────────────────

interface CreateContentModalProps {
  open: boolean;
  defaultType?: ContentType;
  defaultCompany?: string;
  onClose: () => void;
}

export function CreateContentModal({
  open,
  defaultType = "project",
  defaultCompany = "",
  onClose,
}: CreateContentModalProps) {
  const router = useRouter();
  const backdropRef = useRef<HTMLDivElement>(null);

  // ── Form State ──
  const [type, setType] = useState<ContentType>(defaultType);
  const [company, setCompany] = useState(defaultCompany);
  const [difficulty, setDifficulty] = useState<Difficulty>("BEGINNER");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");

  // Path specific
  const [tagline, setTagline] = useState("");
  const [outcome, setOutcome] = useState("");
  const [weeks, setWeeks] = useState(12);

  // Project specific
  const [hours, setHours] = useState(8);
  const [isCapstone, setIsCapstone] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setType(defaultType);
      setCompany(defaultCompany || "");
      setDifficulty("BEGINNER");
      setTitle("");
      setSummary("");
      setTagline("");
      setOutcome("");
      setWeeks(12);
      setHours(8);
      setIsCapstone(false);
      setSuccess(false);
      setError(null);
    }
  }, [open, defaultType, defaultCompany]);

  function onBackdropClick(e: React.MouseEvent) {
    if (e.target === backdropRef.current) onClose();
  }

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = type === "project" ? "/api/projects" : "/api/paths";
      const payload =
        type === "project"
          ? {
              title,
              summary,
              difficulty,
              companySimulation: company || undefined,
              estimatedHours: hours,
              isCapstone,
              problemStatement: summary,
              businessContext: company
                ? `${company} enterprise simulation brief.`
                : "Standard curriculum scenario.",
              architecture: "To be engineered during implementation.",
              techStack: [],
            }
          : {
              title,
              tagline: tagline || summary,
              description: summary,
              outcome,
              difficulty,
              estimatedWeeks: weeks,
              companySimulation: company || undefined,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          Array.isArray(data.error)
            ? data.error.map((e: { message: string }) => e.message).join(", ")
            : data.error || "Failed to create curriculum content"
        );
      }

      // If this is a company simulation project, register with shared simulation store
      if (type === "project" && company) {
        const generatedSlug =
          data.project?.slug ||
          title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");

        simulationStore.addProject({
          id: data.project?.id || `sim-${Date.now()}`,
          slug: generatedSlug,
          title,
          company: company as any,
          difficulty: difficulty as any,
          summary,
          description: summary,
          problemStatement: summary,
          businessContext: "Simulate enterprise-grade engineering inside top tech companies.",
          architecture: "To be engineered during implementation.",
          requirements: ["Deliver end-to-end simulation brief", "Pass test evaluations"],
          techStack: ["Next.js", "TypeScript", "Python"],
          estimatedHours: hours,
          status: "PUBLISHED",
          tasks: [
            {
              id: "t1",
              title: "Review system architecture brief",
              detail: "Review system architecture brief and engineering design specifications.",
              completed: false,
              stage: "ARCHITECTURE" as const,
            },
            {
              id: "t2",
              title: "Implement core simulation components",
              detail: "Implement core simulation components and platform integration.",
              completed: false,
              stage: "IMPLEMENTATION" as const,
            },
            {
              id: "t3",
              title: "Run end-to-end evaluation suite",
              detail: "Run end-to-end evaluation suite and performance benchmarks.",
              completed: false,
              stage: "TESTING" as const,
            },
          ],
        });
      }

      setSuccess(true);
      setTimeout(() => {
        onClose();
        router.refresh();
      }, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      onClick={onBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      {/* ── Rim Border Modal Container ── */}
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-cream/20 bg-[linear-gradient(180deg,#181614_0%,#0E0D0C_100%)] shadow-[0_32px_96px_-20px_rgba(0,0,0,0.95),0_0_40px_-8px_rgba(249,115,22,0.2)] animate-in slide-in-from-bottom-4 duration-300">
        {/* Subtle top amber glint line */}
        <div className="absolute top-0 inset-x-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.6)_50%,transparent_90%)] pointer-events-none" />

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-7 pt-6 pb-5 border-b border-white/[0.08]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-orange/30 bg-orange/10 text-[10px] font-semibold uppercase tracking-widest text-orange shadow-[0_0_12px_-3px_rgba(249,115,22,0.3)]">
                <Sparkles className="w-3 h-3 text-orange" />
                Instructor Studio
              </span>
            </div>
            <h2 className="font-serif text-2xl text-cream font-normal">
              Create Curriculum Content
            </h2>
            <p className="text-xs text-text-muted">
              Authored content is saved to drafts and manageable via the Mentor Studio.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-full border border-cream/15 bg-white/[0.03] text-text-muted hover:text-cream hover:bg-white/[0.08] p-2 transition-all cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Body ── */}
        {success ? (
          <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
            <div className="h-16 w-16 rounded-full border border-emerald-500/40 bg-emerald-500/10 flex items-center justify-center text-emerald-400 shadow-[0_0_24px_-4px_rgba(16,185,129,0.4)]">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="font-serif text-2xl text-cream">
                {type === "project" ? "Project Created" : "Learning Path Created"}
              </p>
              <p className="text-sm text-text-muted mt-1">Saved as draft. Refreshing workspace view…</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-7 py-6 space-y-5 max-h-[75vh] overflow-y-auto">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Row 1: Content Type Switcher */}
            <div>
              <FormLabel required>Content Type</FormLabel>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setType("project")}
                  className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border text-sm transition-all cursor-pointer ${
                    type === "project"
                      ? "border-orange/60 bg-orange/15 text-cream shadow-[0_0_20px_-4px_rgba(249,115,22,0.4)] font-semibold ring-1 ring-orange/30"
                      : "border-white/[0.08] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
                  }`}
                >
                  <FolderGit2 className={`w-4 h-4 ${type === "project" ? "text-orange" : "text-text-muted"}`} />
                  <span>Project Brief</span>
                </button>

                <button
                  type="button"
                  onClick={() => setType("path")}
                  className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border text-sm transition-all cursor-pointer ${
                    type === "path"
                      ? "border-orange/60 bg-orange/15 text-cream shadow-[0_0_20px_-4px_rgba(249,115,22,0.4)] font-semibold ring-1 ring-orange/30"
                      : "border-white/[0.08] bg-white/[0.02] text-text-muted hover:border-cream/30 hover:text-cream"
                  }`}
                >
                  <Compass className={`w-4 h-4 ${type === "path" ? "text-orange" : "text-text-muted"}`} />
                  <span>Learning Path</span>
                </button>
              </div>
            </div>

            {/* Row 2: Company Simulation Track (NO silly emojis) */}
            <div>
              <FormLabel hint="Optional track tag">Company Simulation Track</FormLabel>
              <div className="relative">
                <select
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className={`${inputCls} appearance-none pr-9`}
                >
                  {COMPANY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#141210] text-cream">
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              </div>
            </div>

            {/* Row 3: Difficulty */}
            <div>
              <FormLabel required>Difficulty Tier</FormLabel>
              <div className="relative">
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  required
                  className={`${inputCls} appearance-none pr-9`}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d.value} value={d.value} className="bg-[#141210] text-cream">
                      {d.label} — {d.desc}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              </div>
            </div>

            {/* Row 4: Title */}
            <div>
              <FormLabel required>Title</FormLabel>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === "project"
                    ? "e.g. Enterprise Azure RAG Engine"
                    : "e.g. AI Systems Architect Path"
                }
                className={inputCls}
              />
            </div>

            {/* Row 5: Summary */}
            <div>
              <FormLabel required>
                {type === "project" ? "Problem Statement & Objective" : "Curriculum Description"}
              </FormLabel>
              <textarea
                required
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder={
                  type === "project"
                    ? "State the engineering problem, why it matters, and what the student will deliver..."
                    : "Detail the journey, prerequisites, and target competency..."
                }
                className={`${inputCls} resize-none`}
              />
            </div>

            {/* Path-Specific Fields */}
            {type === "path" && (
              <>
                <div>
                  <FormLabel>Tagline</FormLabel>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Punchy one-sentence summary"
                    className={inputCls}
                  />
                </div>

                <div>
                  <FormLabel required>Graduation Outcome</FormLabel>
                  <input
                    type="text"
                    required
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value)}
                    placeholder="e.g. Able to architect and scale distributed multi-agent systems"
                    className={inputCls}
                  />
                </div>

                <div>
                  <FormLabel>Estimated Duration (weeks)</FormLabel>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={weeks}
                    onChange={(e) => setWeeks(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>
              </>
            )}

            {/* Project-Specific Fields */}
            {type === "project" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <FormLabel>Estimated Hours</FormLabel>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className={inputCls}
                  />
                </div>

                <div>
                  <FormLabel>Capstone Distinction</FormLabel>
                  <div className="flex items-center gap-3 mt-1 h-10">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isCapstone}
                      onClick={() => setIsCapstone((p) => !p)}
                      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 transition-colors cursor-pointer ${
                        isCapstone ? "border-orange bg-orange" : "border-white/[0.15] bg-[#141210]"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform ${
                          isCapstone ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                    <span className="text-xs text-text-muted">
                      {isCapstone ? "Capstone Project" : "Standard Project"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ── Footer Actions ── */}
            <div className="pt-4 pb-1 border-t border-white/[0.08] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-cream/20 bg-white/[0.02] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-cream/10 transition-all cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="rounded-full bg-[linear-gradient(180deg,#FFFFFF_0%,#FAF6F0_55%,#F0E6D4_100%)] px-7 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#0C0B0A] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_8px_24px_-8px_rgba(249,115,22,0.45)] hover:shadow-[0_12px_28px_-6px_rgba(249,115,22,0.65)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Publishing Draft…</span>
                  </>
                ) : (
                  <span>Create {type === "project" ? "Project" : "Path"}</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
