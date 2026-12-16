export type WorkKind = "project" | "simulation";

export interface WorkSummary {
  notes: string | null;
  repoUrl: string | null;
  demoUrl: string | null;
  attachmentName: string | null;
  submittedAt: string | null;
  feedback: string | null;
  reviewedAt: string | null;
  checklist: string[];
  stage?: string;
}

export const workEndpoint = (kind: WorkKind, slug: string, task?: string, learner?: string) => {
  const query = new URLSearchParams();
  if (task) query.set("task", task);
  if (learner) query.set("learner", learner);
  return `/api/lms/work/${kind}/${encodeURIComponent(slug)}${query.size ? `?${query}` : ""}`;
};

export function workStatus(work: Pick<WorkSummary, "reviewedAt" | "submittedAt"> | null) {
  if (work?.reviewedAt) return "Reviewed";
  if (work?.submittedAt) return "Submitted";
  return "Draft";
}

export function projectChecklist(requirements: unknown) {
  if (!Array.isArray(requirements)) return [];
  return Array.from(new Set(requirements.filter((item): item is string => typeof item === "string" && !!item.trim())));
}
