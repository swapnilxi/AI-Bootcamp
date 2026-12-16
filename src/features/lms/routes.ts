/**
 * All API endpoints owned by the LMS feature, in one place.
 * Reuses `/api/courses` where course CRUD & Stripe checkout already exist.
 */

const lmsBase = "/api/lms";
const coursesBase = "/api/courses";

export const LMS_ROUTES = {
  portal: `${lmsBase}/portal`,
  player: (courseId: string, lessonId?: string) =>
    lessonId ? `${lmsBase}/courses/${courseId}/player?lesson=${encodeURIComponent(lessonId)}` : `${lmsBase}/courses/${courseId}/player`,
  modules: (courseId: string) => `${lmsBase}/courses/${courseId}/modules`,
  moduleDetail: (courseId: string, moduleId: string) => `${lmsBase}/courses/${courseId}/modules/${moduleId}`,
  reviews: (courseId: string) => `${lmsBase}/courses/${courseId}/reviews`,
  announcements: (courseId: string) => `${lmsBase}/courses/${courseId}/announcements`,
  certificate: (courseId: string) => `${lmsBase}/courses/${courseId}/certificate`,
  certificateVerify: (code: string) => `${lmsBase}/certificates/${encodeURIComponent(code)}`,
  analytics: (courseId: string) => `${lmsBase}/courses/${courseId}/analytics`,
  notes: (lessonId: string) => `${lmsBase}/lessons/${lessonId}/notes`,
  noteDetail: (lessonId: string, noteId: string) => `${lmsBase}/lessons/${lessonId}/notes/${noteId}`,
  discussions: (lessonId: string) => `${lmsBase}/lessons/${lessonId}/discussions`,
  discussionAction: (discussionId: string) => `${lmsBase}/discussions/${discussionId}`,
  quiz: (lessonId: string) => `${lmsBase}/lessons/${lessonId}/quiz`,
  assignment: (lessonId: string) => `${lmsBase}/lessons/${lessonId}/assignment`,
  resources: (lessonId: string) => `${lmsBase}/lessons/${lessonId}/resources`,
  // Reused from courses feature
  enroll: (courseId: string) => `${coursesBase}/${courseId}/enroll`,
  unlock: (courseId: string) => `${coursesBase}/${courseId}/unlock`,
  checkout: (courseId: string) => `${coursesBase}/${courseId}/checkout`,
  lessonProgress: (courseId: string, lessonId: string) => `${coursesBase}/${courseId}/lessons/${lessonId}/progress`,
  lessonDetail: (courseId: string, lessonId: string) => `${coursesBase}/${courseId}/lessons/${lessonId}`,
} as const;
