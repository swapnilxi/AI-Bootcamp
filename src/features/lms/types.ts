/**
 * Public shapes for the modular LMS feature. Independent of Prisma's
 * generated types so client components and external hosts consume clean JSON.
 */

import type { InteractivityOptions, LessonVariants } from "@/lib/lessons/shared";

export type DifficultyLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PRODUCTION";

export type CourseKind =
  | "FOUNDATION"
  | "TECHNICAL"
  | "DEEP_DIVE"
  | "PROJECT"
  | "CRASH"
  | "INTERVIEW"
  | "ARCHITECTURE"
  | "CAREER";

export type ResourceKind = "link" | "repo" | "pdf" | "slides" | "dataset" | "docs";

export interface LessonResource {
  title: string;
  url: string;
  kind: ResourceKind;
}

export interface LmsInstructorSummary {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  bio?: string | null;
  specialties?: string | null;
}

export interface LmsCourseCardData {
  id: string;
  slug: string;
  title: string;
  description: string;
  kind: CourseKind | string;
  difficulty: DifficultyLevel | string;
  estimatedHours: number;
  price: number;
  isSubscriberOnly: boolean;
  isPasswordProtected: boolean;
  pathTitle: string | null;
  pathSlug: string | null;
  instructor: LmsInstructorSummary | null;
  moduleCount: number;
  lessonCount: number;
  completedLessons: number;
  progressPct: number;
  enrollmentCount: number;
  ratingAvg: number;
  reviewCount: number;
  isEnrolled: boolean;
  canManage: boolean;
  lastLessonId: string | null;
  lastLessonTitle: string | null;
  certificateCode: string | null;
}

export interface LmsCertificateSummary {
  id: string;
  code: string;
  courseId: string;
  courseTitle: string;
  recipientName: string;
  instructorName: string | null;
  issuedAt: string;
}

export interface LmsWorkspaceCardData {
  id: string;
  title: string;
  href: string;
  status: string;
}

export interface LmsPortalData {
  signedIn: boolean;
  myPaths: LmsWorkspaceCardData[];
  myProjects: LmsWorkspaceCardData[];
  mySimulations: LmsWorkspaceCardData[];
  trackCertificates: { code: string; title: string; issuedAt: string }[];
  learningMinutes: number;
  canReview: boolean;
  workspaceNext: { title: string; reason: string; href: string; kind: "path" | "project" | "simulation" } | null;
  user: {
    id: string;
    name: string | null;
    role: string;
    xp: number;
    streakDays: number;
  } | null;
  stats: {
    enrolledCount: number;
    completedCoursesCount: number;
    lessonsCompleted: number;
    certificatesCount: number;
    practiceAccuracy: number;
    masteredSkills: number;
    totalSkills: number;
  };
  continueLearning: LmsCourseCardData | null;
  nextAction: {
    label: string;
    reason: string;
    href: string;
  };
  enrolledCourses: LmsCourseCardData[];
  catalogCourses: LmsCourseCardData[];
  teachingCourses: LmsCourseCardData[];
  certificates: LmsCertificateSummary[];
  recentBookmarks: {
    id: string;
    kind: string;
    label: string;
    href: string;
  }[];
  upcomingEvents: {
    id: string;
    title: string;
    category: string;
    startsAt: string;
    isOnline: boolean;
  }[];
}

export interface LmsLessonOutlineItem {
  id: string;
  moduleId: string | null;
  title: string;
  summary: string | null;
  durationMinutes: number | null;
  estimatedMinutes: number;
  order: number;
  isPreview: boolean;
  hasVideo: boolean;
  lessonType: string;
  isAccessible: boolean;
  isCompleted: boolean;
  approvalStatus: string;
}

export interface LmsModuleGroup {
  id: string;
  title: string;
  summary: string | null;
  order: number;
  lessons: LmsLessonOutlineItem[];
}

export interface LmsLessonDetail {
  id: string;
  courseId: string;
  moduleId: string | null;
  title: string;
  summary: string | null;
  objective: string | null;
  content: string;
  videoUrl: string | null;
  durationMinutes: number | null;
  estimatedMinutes: number;
  difficulty: string;
  keyTakeaways: string[];
  commonMistakes: string[];
  codeExample: string | null;
  resources: LessonResource[];
  isPreview: boolean;
  position: number;
  isCompleted: boolean;
  generatedHtml: string | null;
  variants: LessonVariants | null;
  interactivity: InteractivityOptions | undefined;
  authorName: string | null;
  showAuthor: boolean;
  lessonType: string;
  assignmentPrompt: string | null;
  lastPositionSec: number;
  positionUpdatedAt?: string | null;
  assignmentSubmission: {
    id: string;
    content: string;
    repoUrl: string | null;
    submittedAt: string;
  } | null;
}

export interface LmsNoteItem {
  id: string;
  lessonId: string;
  content: string;
  timestampSec: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface LmsDiscussionReply {
  id: string;
  userId: string;
  userName: string | null;
  userAvatar: string | null;
  userRole: string;
  body: string;
  createdAt: string;
}

export interface LmsDiscussionItem {
  id: string;
  lessonId: string;
  userId: string;
  userName: string | null;
  userAvatar: string | null;
  userRole: string;
  title: string | null;
  body: string;
  isPinned: boolean;
  isAnswered: boolean;
  upvoteCount: number;
  hasUpvoted: boolean;
  createdAt: string;
  replies: LmsDiscussionReply[];
}

export interface LmsReviewItem {
  id: string;
  userId: string;
  userName: string | null;
  userAvatar: string | null;
  rating: number;
  title: string | null;
  comment: string;
  createdAt: string;
}

export interface LmsAnnouncementItem {
  id: string;
  title: string;
  body: string;
  authorName: string | null;
  authorAvatar: string | null;
  createdAt: string;
}

export interface LmsQuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface LmsQuizAttemptSummary {
  id: string;
  score: number;
  total: number;
  passed: boolean;
  createdAt: string;
}

export interface LmsCoursePlayerData {
  course: {
    id: string;
    slug: string;
    title: string;
    description: string;
    syllabus: string | null;
    content: string | null;
    kind: string;
    difficulty: string;
    estimatedHours: number;
    objectives: string[];
    technologies: string[];
    prerequisites: string[];
    price: number;
    isSubscriberOnly: boolean;
    isPasswordProtected: boolean;
    pathTitle: string | null;
    pathSlug: string | null;
    instructor: LmsInstructorSummary | null;
    enrollmentCount: number;
    isEnrolled: boolean;
    unlockedWithPassword: boolean;
    canViewContent: boolean;
    canManage: boolean;
    ratingAvg: number;
    reviewCount: number;
    completedLessons: number;
    totalLessons: number;
    progressPct: number;
    lastLessonId: string | null;
    certificate: LmsCertificateSummary | null;
  };
  modules: LmsModuleGroup[];
  activeLesson: LmsLessonDetail | null;
  prevLessonId: string | null;
  nextLessonId: string | null;
  reviews: LmsReviewItem[];
  announcements: LmsAnnouncementItem[];
  userReview: LmsReviewItem | null;
}

export interface LmsCourseAnalytics {
  courseId: string;
  courseTitle: string;
  enrollmentCount: number;
  completionRatePct: number;
  completedStudents: number;
  certificatesIssued: number;
  ratingAvg: number;
  reviewCount: number;
  unansweredDiscussions: number;
  lessonStats: {
    id: string;
    title: string;
    moduleTitle: string | null;
    completedCount: number;
    completionPct: number;
    discussionCount: number;
  }[];
}
