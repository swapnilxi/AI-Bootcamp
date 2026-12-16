import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canReviewWork, workFields } from "@/features/lms/server/work";
import { getSimulations } from "@/features/lms/server/simulations";
import { WorkReview } from "@/features/lms/components/WorkReview";
import { panel, secondary } from "@/features/lms/components/workspaceStyles";
import { workEndpoint } from "@/features/lms/work";

export default async function ReviewQueue() {
  const session = await getServerSession(authOptions);
  if (!await canReviewWork(session)) notFound();
  const where = { submittedAt: { not: null }, userId: { not: session?.user?.id } };
  const user = { select: { id: true, name: true } } as const;
  const sort = [{ reviewedAt: "asc" }, { submittedAt: "desc" }] as const;
  const [projects, tasks, simulations] = await Promise.all([
    prisma.projectSubmission.findMany({ where: { ...where, project: { company: null, status: "PUBLISHED" } }, select: { id: true, ...workFields, user, project: { select: { title: true, slug: true } } }, orderBy: [...sort], take: 40 }),
    prisma.simulationTaskWork.findMany({ where, select: { ...workFields, slug: true, taskId: true, user }, orderBy: [...sort], take: 40 }),
    getSimulations(),
  ]);
  const entries = [
    ...projects.map((row) => ({ ...row, key: row.id, title: row.project.title, endpoint: workEndpoint("project", row.project.slug, undefined, row.user.id) })),
    ...tasks.flatMap((row) => {
      const simulation = simulations.find((item) => row.slug === item.slug);
      const task = simulation?.tasks.find((item) => row.taskId === item.id);
      return simulation && task ? [{ ...row, key: `${row.slug}:${row.taskId}:${row.user.id}`, title: `${simulation.title} · ${task.title}`, endpoint: workEndpoint("simulation", row.slug, row.taskId, row.user.id) }] : [];
    }),
  ];
  return <div className="mx-auto w-full min-w-0 max-w-4xl space-y-6 px-4 py-8 sm:px-6">
    <Link className={secondary} href="/lms">My Learning</Link>
    <h1 className="font-serif text-4xl text-cream">Submission reviews</h1>
    {!entries.length && <p className="text-text-muted">No submissions to review.</p>}
    {entries.map((entry) => <article className={`${panel} space-y-4`} key={entry.key}>
      <h2 className="font-serif text-2xl text-cream">{entry.title}</h2>
      <p className="text-sm text-text-muted">{entry.user.name || "Learner"} · {entry.reviewedAt ? "Reviewed" : "Awaiting review"}</p>
      <p className="whitespace-pre-wrap break-words text-sm text-cream">{entry.notes}</p>
      <div className="flex flex-wrap gap-3">{entry.attachmentName && <a className={secondary} href={entry.endpoint}>Download attachment</a>}{[[entry.repoUrl, "Repository"], [entry.demoUrl, "Deliverable"]].map(([url, title]) => url && /^https?:\/\//i.test(url) && <a key={title} className={secondary} href={url} target="_blank" rel="noreferrer">{title}</a>)}</div>
      <WorkReview endpoint={entry.endpoint} feedback={entry.feedback} />
    </article>)}
  </div>;
}
