import "server-only";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole, isInstructorRole } from "@/lib/roles";
import { projectChecklist, type WorkSummary } from "../work";

export const workFields = {
  notes: true, repoUrl: true, demoUrl: true, attachmentName: true,
  submittedAt: true, feedback: true, reviewedAt: true,
} as const;

export const projectWorkFields = { ...workFields, checklist: true, stage: true, aiFeedback: true } as const;

type WorkRow = Omit<WorkSummary, "submittedAt" | "reviewedAt" | "checklist"> & {
  submittedAt: Date | null;
  reviewedAt: Date | null;
  checklist?: unknown;
  aiFeedback?: string | null;
};

export function summarizeWork(row: WorkRow | null): WorkSummary | null {
  if (!row) return null;
  return {
    notes: row.notes, repoUrl: row.repoUrl, demoUrl: row.demoUrl, attachmentName: row.attachmentName,
    feedback: row.feedback ?? row.aiFeedback ?? null, stage: row.stage,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    checklist: projectChecklist(row.checklist),
  };
}

export async function canReviewWork(session: Session | null) {
  if (isAdminRole(session?.user?.role)) return true;
  if (!session?.user?.id || !isInstructorRole(session.user.role)) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { approvalStatus: true } });
  return user?.approvalStatus === "APPROVED";
}
