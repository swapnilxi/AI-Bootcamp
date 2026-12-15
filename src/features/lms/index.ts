/**
 * Modular LMS feature — public, client-safe barrel.
 * Server helpers & route handlers live under `@/features/lms/server`.
 */

export type {
  DifficultyLevel,
  CourseKind,
  ResourceKind,
  LessonResource,
  LmsInstructorSummary,
  LmsCourseCardData,
  LmsCertificateSummary,
  LmsPortalData,
  LmsLessonOutlineItem,
  LmsModuleGroup,
  LmsLessonDetail,
  LmsNoteItem,
  LmsDiscussionReply,
  LmsDiscussionItem,
  LmsReviewItem,
  LmsAnnouncementItem,
  LmsQuizQuestion,
  LmsQuizAttemptSummary,
  LmsCoursePlayerData,
  LmsCourseAnalytics,
} from "./types";

export { LMS_ROUTES } from "./routes";

export {
  moduleCreateSchema,
  moduleUpdateSchema,
  lessonResourceSchema,
  lessonResourcesUpdateSchema,
  noteCreateSchema,
  discussionCreateSchema,
  discussionActionSchema,
  reviewCreateSchema,
  announcementCreateSchema,
  quizAttemptSubmitSchema,
} from "./schemas/lms";

export { useLmsPortal } from "./hooks/useLmsPortal";
export { useCoursePlayer } from "./hooks/useCoursePlayer";

// Moved lesson components + LMS portal, player, studio, certificate components
export { LessonViewer } from "./components/LessonViewer";
export type { LessonViewerProps, LessonViewerEndpoints } from "./components/LessonViewer";
export { InteractivityPicker } from "./components/InteractivityPicker";
export { SwipeDeck } from "./components/SwipeDeck";
export { LessonAiPanel } from "./components/LessonAiPanel";

export { LmsPortalShell } from "./components/LmsPortalShell";
export { LmsCourseCard } from "./components/LmsCourseCard";
export { LmsCourseLanding } from "./components/LmsCourseLanding";
export { LmsCoursePlayer } from "./components/LmsCoursePlayer";
export { LmsModuleCurriculum } from "./components/LmsModuleCurriculum";
export { LmsLessonNotes } from "./components/LmsLessonNotes";
export { LmsLessonDiscussions } from "./components/LmsLessonDiscussions";
export { LmsLessonQuiz } from "./components/LmsLessonQuiz";
export { LmsCourseReviews } from "./components/LmsCourseReviews";
export { LmsCreatorStudio } from "./components/LmsCreatorStudio";
export { LmsCertificateView } from "./components/LmsCertificateView";
export { LmsWorkspaceShell } from "./components/LmsWorkspaceShell";
export type {
  LmsSidebarItem,
  LmsSidebarSection,
  LmsWorkspaceShellProps,
} from "./components/LmsWorkspaceShell";
