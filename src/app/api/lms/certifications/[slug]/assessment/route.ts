import { recordLmsEvent } from "@/features/lms/server/analytics";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gradeQuestions } from "@/features/certifications/questions";
import { credentialProgress, issueCredential } from "@/features/lms/server/credentials";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, session] = await Promise.all([params, getServerSession(authOptions)]);
  if (!session?.user?.id) return Response.json({ error: "Sign in to submit an assessment." }, { status: 401 });
  const userId = session.user.id;
  const progress = await credentialProgress(slug, userId);
  if (!progress) return Response.json({ error: "Certification not found." }, { status: 404 });
  if (progress.credential) return Response.json({ code: progress.credential.code });
  if (!progress.eligible) return Response.json({ error: "Complete the required courses first." }, { status: 403 });
  if (progress.canIssue) {
    const credential = await issueCredential({ slug, title: progress.track.title, userId, recipientName: session.user.name || "AI Bootcamp Learner" });
    return Response.json({ code: credential.code });
  }
  const body = await req.json().catch(() => null);
  const parsed = z.array(z.object({ id: z.string(), selected: z.number().int().min(0).max(3) })).max(100).safeParse(body);
  const assessment = progress.assessment;
  if (!assessment || !assessment.questions.length || !parsed.success || parsed.data.length !== assessment.questions.length) return Response.json({ error: "Answer every assessment question." }, { status: 400 });
  const answers = new Map(parsed.data.map((answer) => [answer.id, answer.selected]));
  if (!assessment.questions.every(({ id }) => answers.has(id))) return Response.json({ error: "The submitted questions do not match this assessment." }, { status: 400 });
  const grades = gradeQuestions(progress.certification, parsed.data);
  if (!grades) return Response.json({ error: "Assessment could not be graded." }, { status: 400 });
  const score = grades.filter((grade) => grade.selected === grade.correct).length;
  const total = grades.length;
  const passed = score * 100 >= total * assessment.passPercent;
  await prisma.$transaction(async (tx) => {
    const attempt = await tx.lmsCredentialAttempt.create({ data: { userId, slug, score, total, passed } });
    await recordLmsEvent({ name: "quiz_submit", userId, subjectId: attempt.id, properties: { certification: slug, score, total, passed } }, tx);
  });
  const credential = passed ? await issueCredential({ slug, title: progress.track.title, userId, recipientName: session.user.name || "AI Bootcamp Learner" }) : null;
  return Response.json({ code: credential?.code ?? null, attempt: { score, total, passed } });
}
