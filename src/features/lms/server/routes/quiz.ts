import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod/v4";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aiPreflight } from "@/lib/ai/guard";
import { describeAiError } from "@/lib/ai/client";
import { AiRefusalError, generateStructured } from "@/lib/ai/structured";
import { BRAND_VOICE } from "@/lib/ai/prompts";
import { awardLearningXp, resolveLessonAccess } from "../access";
import { quizAttemptSubmitSchema } from "../../schemas/lms";

interface LessonParams {
  params: Promise<{ lessonId: string }>;
}

const QuizSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()),
        answerIndex: z.number().int(),
        explanation: z.string(),
      })
    )
    .describe("5 multiple choice questions"),
});

/** Deterministic fallback questions built from lesson metadata when AI isn't configured. */
function buildDeterministicQuiz(lesson: {
  title: string;
  summary: string | null;
  objective: string | null;
  keyTakeaways: unknown;
}) {
  const takeaways = Array.isArray(lesson.keyTakeaways)
    ? lesson.keyTakeaways.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : [];

  const questions = [
    {
      question: `What is the primary learning goal of "${lesson.title}"?`,
      options: [
        lesson.objective || lesson.summary || `Master the core concepts and implementation patterns of ${lesson.title}`,
        "Skip directly to deploying unrelated static assets",
        "Disable all validation and error handling in production",
        "Replace system architecture with manual spreadsheets",
      ],
      answerIndex: 0,
      explanation: lesson.objective || lesson.summary || `This lesson focuses on mastering ${lesson.title}.`,
    },
  ];

  if (takeaways.length > 0) {
    questions.push({
      question: `Which of the following is a key takeaway from "${lesson.title}"?`,
      options: [
        "Never measure or evaluate system output",
        takeaways[0],
        "Hardcode secrets directly in client-side bundles",
        "Ignore data quality and schema contracts",
      ],
      answerIndex: 1,
      explanation: `Key takeaway from the lesson: ${takeaways[0]}`,
    });
  }

  return questions;
}

export async function GET(_req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const attempts = session?.user?.id
      ? await prisma.lessonQuizAttempt.findMany({
          where: { userId: session.user.id, lessonId },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: { id: true, score: true, total: true, passed: true, createdAt: true },
        })
      : [];

    // Also include any authored PracticeQuestions attached to this lesson
    const authored = await prisma.practiceQuestion.findMany({
      where: { lessonId, status: "PUBLISHED" },
      take: 5,
      select: { prompt: true, options: true, answer: true, explanation: true },
    });

    const authoredQuestions = authored
      .map((q) => {
        const opts = Array.isArray(q.options)
          ? q.options.filter((o): o is string => typeof o === "string")
          : [];
        const answerIndex = opts.findIndex((o) => o === q.answer);
        if (opts.length < 2 || answerIndex < 0) return null;
        return {
          question: q.prompt,
          options: opts,
          answerIndex,
          explanation: q.explanation,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return NextResponse.json({
      attempts: attempts.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
      })),
      authoredQuestions,
    });
  } catch (error) {
    console.error("GET lesson quiz error:", error);
    return NextResponse.json({ error: "Failed to load quiz data" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: LessonParams) {
  try {
    const { lessonId } = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Please sign in to take quizzes" }, { status: 401 });
    }

    const access = await resolveLessonAccess(session, lessonId);
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const body = await req.json().catch(() => ({}));

    // Branch 1: Submitting answers for grading & persistence
    if (Array.isArray(body?.answers) && Array.isArray(body?.questions)) {
      const parsed = quizAttemptSubmitSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid quiz submission" }, { status: 400 });
      }

      const { questions, answers } = parsed.data;
      const total = questions.length;
      const score = questions.reduce((sum, q, i) => sum + (answers[i] === q.answerIndex ? 1 : 0), 0);
      const passed = total > 0 && score / total >= 0.6;

      const attempt = await prisma.lessonQuizAttempt.create({
        data: {
          userId: session.user.id,
          lessonId,
          score,
          total,
          passed,
          questions,
          answers,
        },
      });

      if (passed) {
        await awardLearningXp(session.user.id, 30).catch(() => {});
      }

      return NextResponse.json({
        attempt: {
          id: attempt.id,
          score: attempt.score,
          total: attempt.total,
          passed: attempt.passed,
          createdAt: attempt.createdAt.toISOString(),
        },
      });
    }

    // Branch 2: Generate a new quiz (AI when configured, deterministic fallback otherwise)
    const preflight = await aiPreflight(req, "quiz", session.user.id, 15);
    if (!preflight.ok) {
      const fallback = buildDeterministicQuiz(access.lesson);
      return NextResponse.json({ questions: fallback, source: "curriculum" });
    }

    try {
      const quiz = await generateStructured({
        credential: preflight.credential,
        schema: QuizSchema,
        effort: "medium",
        system: `${BRAND_VOICE}
Write a 5-question multiple-choice quiz grounded strictly in the lesson text. Every question has 4 plausible options and a concise explanation.`,
        prompt: `<lesson_title>${access.lesson.title}</lesson_title>\n<lesson_notes>\n${access.lesson.content}\n</lesson_notes>`,
      });

      const questions = quiz.questions
        .filter((q) => q.options.length >= 2 && q.answerIndex >= 0 && q.answerIndex < q.options.length)
        .slice(0, 5)
        .map((q) => ({ ...q, options: q.options.slice(0, 4) }))
        .filter((q) => q.answerIndex < q.options.length);

      if (questions.length === 0) {
        return NextResponse.json({ questions: buildDeterministicQuiz(access.lesson), source: "curriculum" });
      }
      return NextResponse.json({ questions, source: "ai" });
    } catch (err) {
      if (err instanceof AiRefusalError) {
        return NextResponse.json({ questions: buildDeterministicQuiz(access.lesson), source: "curriculum" });
      }
      const { message, status } = describeAiError(err);
      return NextResponse.json({ error: message }, { status });
    }
  } catch (error) {
    console.error("POST lesson quiz error:", error);
    return NextResponse.json({ error: "Failed to process quiz" }, { status: 500 });
  }
}
