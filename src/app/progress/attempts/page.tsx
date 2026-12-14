import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/learning/primitives";
import { Button } from "@/components/ui/Button";

const pageSize = 20;

export const metadata = { title: "Practice History | AI Bootcamp" };

export default async function PracticeHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/progress/attempts");

  const requested = Number((await searchParams).page);
  const where = { userId: session.user.id };
  const count = await prisma.practiceAttempt.count({ where });
  const lastPage = Math.max(1, Math.ceil(count / pageSize));
  const page = Number.isSafeInteger(requested) ? Math.min(Math.max(requested, 1), lastPage) : 1;
  const attempts = await prisma.practiceAttempt.findMany({
    where,
    skip: (page - 1) * pageSize,
    take: pageSize,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      answer: true,
      isCorrect: true,
      createdAt: true,
      question: { select: { prompt: true } },
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6">
      <PageHeader
        eyebrow="Your progress"
        title="Practice history"
        actions={<Button href="/progress" variant="secondary" size="sm">Back to progress</Button>}
      />
      {attempts.length ? (
        <ul className="space-y-3">
          {attempts.map((attempt) => (
            <li key={attempt.id}>
              <details className="editorial-card glow-tl rounded-2xl p-5">
                <summary className="cursor-pointer space-x-2 break-words text-sm text-cream">
                  <span className="font-semibold">{attempt.question.prompt}</span>
                  <span className={attempt.isCorrect ? "text-emerald-400" : "text-orange"}>
                    {attempt.isCorrect ? "Correct" : "Incorrect"}
                  </span>
                </summary>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm text-text-muted">{attempt.answer || "No answer entered"}</p>
                <time className="mt-2 block text-xs text-text-muted" dateTime={attempt.createdAt.toISOString()}>
                  {attempt.createdAt.toISOString().slice(0, 10)}
                </time>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-4 rounded-2xl border border-line p-6">
          <p className="text-sm text-text-muted">Your answers will appear here once you complete a practice question.</p>
          <Button href="/practice" size="sm">Start practice</Button>
        </div>
      )}
      {lastPage > 1 && (
        <nav aria-label="Practice history pages" className="flex flex-wrap items-center gap-3">
          {page > 1 && <Button href={`/progress/attempts?page=${page - 1}`} variant="secondary" size="sm">Previous</Button>}
          <span className="text-sm text-text-muted">Page {page} of {lastPage}</span>
          {page < lastPage && <Button href={`/progress/attempts?page=${page + 1}`} variant="secondary" size="sm">Next</Button>}
        </nav>
      )}
    </div>
  );
}
