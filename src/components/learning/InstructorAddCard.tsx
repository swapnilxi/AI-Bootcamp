"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { isInstructorRole } from "@/lib/roles";
import { CreateContentModal } from "@/components/learning/CreateContentModal";
import { Plus } from "lucide-react";

type ContentType = "project" | "path";

interface InstructorAddCardProps {
  /** Whether the card is for a project or a path */
  type: ContentType;
  /** Optional company preset for company simulations (e.g. "Microsoft", "Apple") */
  company?: string;
  /** Label shown below the + icon */
  label?: string;
  /** Short sub-label */
  sublabel?: string;
}

/**
 * A dashed rim-bordered card with a theme-styled plus medallion that appears only for
 * INSTRUCTOR / ADMIN / SUPER_ADMIN sessions.
 * Clicking it opens the unified CreateContentModal.
 */
export function InstructorAddCard({
  type,
  company,
  label,
  sublabel,
}: InstructorAddCardProps) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  if (!isInstructorRole(session?.user?.role)) return null;

  const defaultLabel = company
    ? `Add ${company} Simulation`
    : type === "project"
    ? "Add New Project"
    : "Add New Path";

  const defaultSub = company
    ? `Create a ${company} production simulation project`
    : type === "project"
    ? "Create a project brief for students"
    : "Create a learning path for students";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label ?? defaultLabel}
        className="
          group relative flex flex-col items-center justify-center gap-3.5
          min-h-[220px] w-full rounded-2xl border border-dashed border-orange/35
          bg-[radial-gradient(circle_at_50%_50%,rgba(249,115,22,0.05)_0%,transparent_75%)]
          [background-image:radial-gradient(circle,rgba(249,115,22,0.08)_1px,transparent_1px)]
          [background-size:18px_18px]
          hover:border-orange/70 hover:bg-orange/[0.04]
          transition-all duration-300 ease-out
          hover:shadow-[0_0_32px_-6px_rgba(249,115,22,0.35)]
          cursor-pointer select-none p-6 text-center
        "
      >
        {/* Subtle rim glint on hover */}
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(249,115,22,0.4)_50%,transparent_90%)] opacity-0 group-hover:opacity-100 transition-opacity" />

        {/* Plus Medallion with subtle glow */}
        <span
          className="
            flex items-center justify-center
            w-12 h-12 rounded-full
            border border-orange/40
            bg-orange/10 text-orange
            group-hover:border-orange group-hover:bg-orange/20 group-hover:scale-105
            shadow-[0_0_20px_-4px_rgba(249,115,22,0.3)]
            transition-all duration-300
          "
          aria-hidden="true"
        >
          <Plus className="w-5 h-5 text-orange" />
        </span>

        {/* Labels */}
        <div className="text-center px-2 space-y-1">
          <p className="text-sm font-semibold text-cream group-hover:text-orange transition-colors">
            {label ?? defaultLabel}
          </p>
          {(sublabel ?? defaultSub) && (
            <p className="text-xs text-text-muted/80">{sublabel ?? defaultSub}</p>
          )}
        </div>
      </button>

      <CreateContentModal
        open={open}
        defaultType={type}
        defaultCompany={company}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
