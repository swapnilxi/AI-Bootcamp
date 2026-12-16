import "server-only";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { isSubscriberRole } from "@/lib/roles";
import { lmsLinks } from "../links";
import { resumeLesson, unlockPathItems } from "../progress";

export async function getLmsPathData(session: Session | null, pathSlug: string) {
  const userId = session?.user?.id;
  const path = await prisma.learningPath.findFirst({
    where: { slug: pathSlug, status: "PUBLISHED" },
    include: {
      milestones: { orderBy: { order: "asc" } },
      courses: {
        where: { isPublished: true, approvalStatus: "APPROVED" },
        orderBy: [{ order: "asc" }, { id: "asc" }],
        include: {
          modules: { orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true } },
          lessons: {
            where: { approvalStatus: "APPROVED" },
            orderBy: [{ order: "asc" }, { id: "asc" }],
            select: { id: true, moduleId: true, title: true, durationMinutes: true, estimatedMinutes: true },
          },
        },
      },
      projects: {
        where: { status: "PUBLISHED", company: null },
        orderBy: [{ order: "asc" }, { id: "asc" }],
        select: { id: true, slug: true, title: true, summary: true, estimatedHours: true },
      },
    },
  });
  if (!path) return null;

  const courseIds = path.courses.map((course) => course.id);
  const [pathEnrollment, enrollments, progress, submissions] = userId ? await Promise.all([
    prisma.pathEnrollment.findUnique({ where: { userId_pathId: { userId, pathId: path.id } } }),
    prisma.enrollment.findMany({ where: { userId, courseId: { in: courseIds } } }),
    prisma.lessonProgress.findMany({ where: { userId, lesson: { courseId: { in: courseIds } } }, select: { lessonId: true, completedAt: true, lastPositionSec: true } }),
    prisma.projectSubmission.findMany({ where: { userId, projectId: { in: path.projects.map((project) => project.id) } }, select: { projectId: true, submittedAt: true } }),
  ]) : [null, [], [], []] as const;

  const completed = new Set(progress.filter((row) => row.completedAt).map((row) => row.lessonId));
  const started = new Set(progress.filter((row) => row.completedAt || row.lastPositionSec > 0).map((row) => row.lessonId));
  const courseItems = path.courses.map((course) => {
    const lessons = [
      ...course.modules.flatMap((module) => course.lessons.filter((lesson) => lesson.moduleId === module.id)),
      ...course.lessons.filter((lesson) => !course.modules.some((module) => module.id === lesson.moduleId)),
    ];
    const enrollment = enrollments.find((row) => row.courseId === course.id);
    const canContinue = enrollment && (!course.isPasswordProtected || enrollment.unlockedWithPassword) && (!course.isSubscriberOnly || isSubscriberRole(session?.user?.role));
    const next = resumeLesson(lessons, completed, enrollment?.lastLessonId);
    const courseCompleted = lessons.length > 0 && lessons.every((lesson) => completed.has(lesson.id));
    const totalMinutes = lessons.reduce((sum, lesson) => sum + (lesson.durationMinutes ?? lesson.estimatedMinutes), 0) || course.estimatedHours * 60;
    const remainingMinutes = lessons.length ? lessons.reduce((sum, lesson) => sum + (completed.has(lesson.id) ? 0 : lesson.durationMinutes ?? lesson.estimatedMinutes), 0) : totalMinutes;
    const result = {
      id: course.id, slug: course.slug, title: course.title, description: course.description,
      totalMinutes, remainingMinutes,
      nextLesson: next?.title ?? null,
      href: lmsLinks.course(course.slug, canContinue ? next?.id : null, path.slug),
      overviewHref: lmsLinks.course(course.slug, null, path.slug),
      autoEnroll: !!next && !enrollment && Number(course.price) === 0 && !course.isSubscriberOnly && !course.isPasswordProtected,
      playerHref: next ? lmsLinks.course(course.slug, next.id, path.slug) : lmsLinks.course(course.slug, null, path.slug),
      isCompleted: courseCompleted,
      blocksFollowing: lessons.length > 0,
      isStarted: !!enrollment?.lastAccessedAt || lessons.some((lesson) => started.has(lesson.id)),
    };
    return result;
  });
  const projectItems = path.projects.map((project) => {
    const submission = submissions.find((row) => row.projectId === project.id);
    const isCompleted = !!submission?.submittedAt;
    const result = {
      ...project, description: project.summary, nextLesson: null, autoEnroll: false, playerHref: "",
      href: lmsLinks.project(project.slug, undefined, path.slug),
      totalMinutes: project.estimatedHours * 60, remainingMinutes: isCompleted ? 0 : project.estimatedHours * 60,
      isCompleted, blocksFollowing: true, isStarted: !!submission,
    };
    return result;
  });
  const items = unlockPathItems([...courseItems, ...projectItems]);
  const courses = items.slice(0, courseItems.length) as Array<(typeof courseItems)[number] & { isUnlocked: boolean }>;
  const projects = items.slice(courseItems.length) as Array<(typeof projectItems)[number] & { isUnlocked: boolean }>;
  const total = items.reduce((sum, item) => sum + item.totalMinutes, 0);
  const remainingMinutes = items.reduce((sum, item) => sum + item.remainingMinutes, 0);
  return {
    signedIn: !!userId, isEnrolled: !!pathEnrollment,
    path: { id: path.id, slug: path.slug, title: path.title, description: path.description, outcome: path.outcome, difficulty: path.difficulty, estimatedWeeks: path.estimatedWeeks },
    milestones: path.milestones.map(({ id, title, summary }) => ({ id, title, summary })),
    courses, projects, remainingMinutes,
    overallPct: total ? Math.floor((total - remainingMinutes) / total * 100) : 0,
    next: items.find((item) => item.isUnlocked && !item.isCompleted && item.blocksFollowing) ?? null,
  };
}

export type LmsPathData = NonNullable<Awaited<ReturnType<typeof getLmsPathData>>>;
