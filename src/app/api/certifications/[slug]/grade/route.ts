import { NextResponse } from "next/server";
import { z } from "zod";
import { getCertification } from "@/features/certifications/catalog";
import { gradeQuestions } from "@/features/certifications/questions";

const answerSchema = z.object({
  id: z.string().min(1).max(120),
  selected: z.number().int().min(0).max(3).nullable(),
});
const submissionsSchema = z.array(answerSchema).min(1).max(100).refine(
  (answers) => new Set(answers.map(({ id }) => id)).size === answers.length,
);

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const certification = getCertification((await params).slug);
  if (!certification) return NextResponse.json({ error: "Certification not found." }, { status: 404 });

  const parsed = submissionsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid answers." }, { status: 400 });

  const grades = gradeQuestions(certification, parsed.data);
  if (!grades) return NextResponse.json({ error: "Question not found." }, { status: 400 });
  return NextResponse.json({ grades });
}
