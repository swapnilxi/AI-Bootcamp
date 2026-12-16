import type { LmsCoursePlayerData } from "./types";

export function lessonTotals(total: number, done: number) {
  const completed = Math.max(0, Math.min(total, done));
  return { total, completed, percent: total ? Math.floor(completed / total * 100) : 0, complete: total > 0 && completed === total };
}

export function resumeLesson<T extends { id: string }>(lessons: T[], completed: ReadonlySet<string>, lastId?: string | null) {
  return lessons.find((lesson) => lesson.id === lastId && !completed.has(lesson.id))
    ?? lessons.find((lesson) => !completed.has(lesson.id))
    ?? lessons[0];
}

export function unlockPathItems<T extends { isCompleted: boolean; blocksFollowing: boolean }>(items: T[]) {
  let prerequisitesMet = true;
  return items.map((item) => {
    const isUnlocked = prerequisitesMet || item.isCompleted;
    if (item.blocksFollowing) prerequisitesMet &&= item.isCompleted;
    return { ...item, isUnlocked };
  });
}

export function withLessonCompletion(data: LmsCoursePlayerData, lessonId: string, completed: boolean): LmsCoursePlayerData {
  const current = data.modules.flatMap((module) => module.lessons).find((lesson) => lesson.id === lessonId);
  if (!current || current.isCompleted === completed) return data;
  const totals = lessonTotals(data.course.totalLessons, data.course.completedLessons + (completed ? 1 : -1));
  return {
    ...data,
    course: { ...data.course, completedLessons: totals.completed, progressPct: totals.percent },
    activeLesson: data.activeLesson?.id === lessonId ? { ...data.activeLesson, isCompleted: completed } : data.activeLesson,
    modules: data.modules.map((module) => ({
      ...module,
      lessons: module.lessons.map((item) => item.id === lessonId ? { ...item, isCompleted: completed } : item),
    })),
  };
}
