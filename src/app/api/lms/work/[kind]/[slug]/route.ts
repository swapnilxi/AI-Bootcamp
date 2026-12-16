import { getServerSession } from "next-auth/next";
import { ProjectStage } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findSimulation } from "@/features/lms/server/simulations";
import { canReviewWork, projectWorkFields, summarizeWork, workFields } from "@/features/lms/server/work";
import { projectChecklist } from "@/features/lms/work";

type Params = { params: Promise<{ kind: string; slug: string }> };
const maxFile = 2 * 1024 * 1024;
const failure = (error: string, status = 400) => Response.json({ error }, { status });

async function target(req: Request, params: Params["params"]) {
  const { kind, slug } = await params;
  const session = await getServerSession(authOptions);
  const actor = session?.user?.id;
  if (!actor) return { error: failure("Sign in to access submissions.", 401) };
  const query = new URL(req.url).searchParams;
  const userId = query.get("learner") || actor;
  if (userId !== actor && !await canReviewWork(session)) return { error: failure("Reviewer access required.", 403) };
  if (kind === "project") {
    const project = await prisma.project.findFirst({ where: { slug, company: null, status: "PUBLISHED" }, select: { id: true, requirements: true } });
    if (project) return { kind: "project" as const, actor, project, key: { userId, projectId: project.id } };
  }
  if (kind === "simulation") {
    const simulation = await findSimulation(slug);
    const taskId = query.get("task");
    const task = simulation?.tasks.find((item) => item.id === taskId);
    if (simulation && task) return { kind: "simulation" as const, actor, key: { userId, slug: simulation.slug, taskId: task.id } };
  }
  return { error: failure("Learning item not found.", 404) };
}

export async function GET(req: Request, { params }: Params) {
  const item = await target(req, params);
  if (item.error) return item.error;
  const select = { attachment: true, attachmentName: true, submittedAt: true } as const;
  const row = item.kind === "project"
    ? await prisma.projectSubmission.findUnique({ where: { userId_projectId: item.key }, select })
    : await prisma.simulationTaskWork.findUnique({ where: { userId_slug_taskId: item.key }, select });
  if (!row?.attachment || (item.actor !== item.key.userId && !row.submittedAt)) return failure("Attachment not found.", 404);
  return new Response(Uint8Array.from(row.attachment), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.attachmentName ?? "submission")}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function POST(req: Request, { params }: Params) {
  const item = await target(req, params);
  if (item.error) return item.error;
  if (Number(req.headers.get("content-length")) > maxFile + 64_000) return failure("Attachments must be 2 MB or smaller.", 413);
  const form = await req.formData().catch(() => null);
  if (!form) return failure("Invalid submission form.");
  const str = (key: string) => String(form.get(key) ?? "").trim();
  const intent = str("intent");
  if (intent === "review") {
    if (item.actor === item.key.userId) return failure("A reviewer must be a different learner or staff account.", 403);
    const feedback = str("feedback");
    if (!feedback || feedback.length > 10_000) return failure("Enter feedback of up to 10,000 characters.");
    const data = { feedback, reviewedAt: new Date() };
    const result = item.kind === "project"
      ? await prisma.projectSubmission.updateMany({ where: { ...item.key, submittedAt: { not: null } }, data })
      : await prisma.simulationTaskWork.updateMany({ where: { ...item.key, submittedAt: { not: null } }, data });
    return result.count ? Response.json({ ok: true }) : failure("Submission is no longer available.", 409);
  }
  if (item.actor !== item.key.userId) return failure("Only the learner can change their submission.", 403);
  if (intent !== "save" && intent !== "submit") return failure("Invalid submission action.");
  const previous = item.kind === "project"
    ? await prisma.projectSubmission.findUnique({ where: { userId_projectId: item.key }, select: { submittedAt: true, attachmentName: true } })
    : await prisma.simulationTaskWork.findUnique({ where: { userId_slug_taskId: item.key }, select: { submittedAt: true, attachmentName: true } });
  if (previous?.submittedAt && intent === "save") return failure("Use Resubmit to update work already sent for review.", 409);
  const notes = str("notes");
  const demoUrl = str("demoUrl");
  const repoUrl = str("repoUrl");
  if (notes.length > 20_000 || ![demoUrl, repoUrl].every(validLink)) return failure("Use HTTP or HTTPS links and notes of up to 20,000 characters.");
  const file = form.get("attachment");
  const hasFile = file instanceof File && file.size > 0;
  if (hasFile && file.size > maxFile) return failure("Attachments must be 2 MB or smaller.", 413);
  const remove = form.get("removeAttachment") === "on";
  if (intent === "submit" && !demoUrl && !repoUrl && !hasFile && (!previous?.attachmentName || remove)) return failure("Attach a file or add a submission link.");
  const data = {
    notes: notes || null, demoUrl: demoUrl || null, repoUrl: repoUrl || null,
    ...(hasFile ? { attachment: new Uint8Array(await file.arrayBuffer()), attachmentName: file.name.slice(0, 180).toWellFormed() } : remove ? { attachment: null, attachmentName: null } : {}),
    ...(intent === "submit" ? { submittedAt: new Date(), feedback: null, reviewedAt: null } : {}),
  };
  if (item.kind === "project") {
    const requirements = projectChecklist(item.project.requirements);
    const checks = new Set(form.getAll("checklist"));
    const checklist = requirements.filter((value) => checks.has(value));
    if (intent === "submit" && checklist.length < requirements.length) return failure("Complete the deliverable checklist before submitting.");
    const stage = str("stage") as ProjectStage;
    if (!Object.values(ProjectStage).includes(stage)) return failure("Choose a project milestone.");
    const values = { ...data, checklist, stage };
    const row = await prisma.projectSubmission.upsert({ where: { userId_projectId: item.key }, create: { ...item.key, ...values }, update: values, select: projectWorkFields });
    return Response.json({ work: summarizeWork(row) });
  }
  const values = { ...data, ...(intent === "submit" ? { completed: true } : {}) };
  const row = await prisma.simulationTaskWork.upsert({ where: { userId_slug_taskId: item.key }, create: { ...item.key, ...values }, update: values, select: workFields });
  return Response.json({ work: summarizeWork(row) });
}

function validLink(value: string) {
  if (!value) return true;
  const url = URL.parse(value);
  return value.length <= 2048 && (url?.protocol === "https:" || url?.protocol === "http:");
}
