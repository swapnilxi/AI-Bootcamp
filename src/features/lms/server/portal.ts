import "server-only";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { isAdminRole } from "@/lib/roles";
import { getLearnerSnapshot } from "@/lib/learning/progress";
import { parseInteractivity, type LessonVariants } from "@/lib/lessons/shared";
import { resolveCourseAndAccess } from "./access";
import { lmsLinks } from "../links";
import { lessonTotals, resumeLesson } from "../progress";
import { getLearnerWorkspaces } from "./learner-workspaces";
import { currentStreak } from "./learning-day";
import type {
  LessonResource,
  LmsCourseAnalytics,
  LmsCourseCardData,
  LmsCoursePlayerData,
  LmsLessonDetail,
  LmsLessonOutlineItem,
  LmsModuleGroup,
  LmsPortalData,
} from "../types";

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
}

function toResources(val: unknown): LessonResource[] {
  if (!Array.isArray(val)) return [];
  return val.filter(
    (x): x is LessonResource =>
      !!x &&
      typeof x === "object" &&
      typeof (x as LessonResource).title === "string" &&
      typeof (x as LessonResource).url === "string"
  );
}

export async function getLmsPortalData(session: Session | null): Promise<LmsPortalData> {
  const userId = session?.user?.id;
  const userRole = session?.user?.role || "USER";
  const isAdmin = isAdminRole(userRole);

  const [snap, courses, enrollments, progressRows, reviews, certificates, bookmarks, upcomingEvents, userRow, workspaces] =
    await Promise.all([
      getLearnerSnapshot(userId),
      prisma.course.findMany({
        where: isAdmin
          ? undefined
          : {
              OR: [
                { isPublished: true, approvalStatus: "APPROVED" },
                ...(userId ? [{ instructorId: userId }] : []),
              ],
            },
        orderBy: [{ order: "asc" }, { createdAt: "desc" }],
        include: {
          path: { select: { title: true, slug: true } },
          instructor: { select: { id: true, name: true, avatarUrl: true } },
          lessons: {
            where: { approvalStatus: "APPROVED" },
            orderBy: { order: "asc" },
            select: { id: true, title: true },
          },
          _count: { select: { modules: true, enrollments: true } },
        },
      }),
      userId
        ? prisma.enrollment.findMany({
            where: { userId },
            orderBy: [{ lastAccessedAt: "desc" }, { enrolledAt: "desc" }],
            select: { courseId: true, lastLessonId: true, lastAccessedAt: true },
          })
        : Promise.resolve([]),
      userId
        ? prisma.lessonProgress.findMany({
            where: { userId, completedAt: { not: null } },
            select: { lessonId: true },
          })
        : Promise.resolve([]),
      prisma.courseReview.groupBy({
        by: ["courseId"],
        _avg: { rating: true },
        _count: { rating: true },
      }),
      userId
        ? prisma.certificate.findMany({
            where: { userId },
            orderBy: { issuedAt: "desc" },
          })
        : Promise.resolve([]),
      userId
        ? prisma.bookmark.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 6,
            select: { id: true, kind: true, label: true, href: true },
          })
        : Promise.resolve([]),
      prisma.event.findMany({
        where: { isPublished: true, approvalStatus: "APPROVED", startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 4,
        select: { id: true, title: true, category: true, startsAt: true, isOnline: true },
      }),
      userId
        ? prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, name: true, role: true, xp: true, streakDays: true, lastActiveOn: true },
          })
        : Promise.resolve(null),
      getLearnerWorkspaces(session),
    ]);

  const completedSet = new Set(progressRows.map((p) => p.lessonId));
  const enrollmentMap = new Map(enrollments.map((e) => [e.courseId, e]));
  const reviewMap = new Map(
    reviews.map((r) => [
      r.courseId,
      {
        avg: r._avg.rating ? Math.round(r._avg.rating * 10) / 10 : 0,
        count: r._count.rating,
      },
    ])
  );
  const certByCourse = new Map(certificates.map((c) => [c.courseId, c]));

  const cardById = new Map<string, LmsCourseCardData>();
  const allCards: LmsCourseCardData[] = courses.map((c) => {
    const enroll = enrollmentMap.get(c.id);
    const totalLessons = c.lessons.length;
    const completedLessons = c.lessons.filter((l) => completedSet.has(l.id)).length;
    const progressPct = lessonTotals(totalLessons, completedLessons).percent;
    const ratingInfo = reviewMap.get(c.id);
    const cert = certByCourse.get(c.id);

    const resumeTarget = resumeLesson(c.lessons, completedSet, enroll?.lastLessonId) ?? null;

    const card: LmsCourseCardData = {
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      kind: c.kind,
      difficulty: c.difficulty,
      estimatedHours: c.estimatedHours,
      price: Number(c.price),
      isSubscriberOnly: c.isSubscriberOnly,
      isPasswordProtected: c.isPasswordProtected,
      pathTitle: c.path?.title ?? null,
      pathSlug: c.path?.slug ?? null,
      instructor: c.instructor,
      moduleCount: c._count.modules,
      lessonCount: totalLessons,
      completedLessons,
      progressPct,
      enrollmentCount: c._count.enrollments,
      ratingAvg: ratingInfo?.avg ?? 0,
      reviewCount: ratingInfo?.count ?? 0,
      isEnrolled: !!enroll,
      canManage: isAdmin || (!!userId && c.instructorId === userId),
      lastLessonId: resumeTarget?.id ?? null,
      lastLessonTitle: resumeTarget?.title ?? null,
      certificateCode: cert?.code ?? null,
    };
    cardById.set(c.id, card);
    return card;
  });

  // Preserve recent-access ordering for enrolled courses
  const enrolledCourses = enrollments
    .map((e) => cardById.get(e.courseId))
    .filter((c): c is LmsCourseCardData => !!c);

  const catalogCourses = allCards.filter((c) => {
    const raw = courses.find((x) => x.id === c.id);
    return raw ? raw.isPublished && raw.approvalStatus === "APPROVED" : true;
  });

  const teachingCourses = userId
    ? allCards.filter((c) => {
        const raw = courses.find((x) => x.id === c.id);
        return raw ? raw.instructorId === userId || isAdmin : false;
      })
    : [];

  const continueLearning =
    enrolledCourses.find((c) => c.completedLessons < c.lessonCount) ?? null;

  const completedCoursesCount = enrolledCourses.filter(
    (c) => c.lessonCount > 0 && c.completedLessons >= c.lessonCount
  ).length;

  const workspaceNext = workspaces.workspaceNext;
  const recommended = workspaceNext?.kind === "path" || (!continueLearning && workspaceNext) ? {
    label: workspaceNext.title, reason: workspaceNext.reason, href: workspaceNext.href,
  } : continueLearning ? {
    label: continueLearning.title,
    reason: continueLearning.lastLessonTitle ? `Next lesson · ${continueLearning.lastLessonTitle}` : `Resume your course`,
    href: lmsLinks.course(continueLearning.slug, continueLearning.lastLessonId),
  } : snap.nextAction;

  return {
    ...workspaces,
    signedIn: !!userRow,
    user: userRow
      ? {
          id: userRow.id,
          name: userRow.name,
          role: userRow.role,
          xp: userRow.xp,
          streakDays: currentStreak(userRow.streakDays, userRow.lastActiveOn),
        }
      : null,
    stats: {
      enrolledCount: enrolledCourses.length,
      completedCoursesCount,
      lessonsCompleted: snap.lessonsCompleted,
      certificatesCount: certificates.length + workspaces.trackCertificates.length,
      practiceAccuracy: snap.practiceAccuracy,
      masteredSkills: snap.mastered,
      totalSkills: snap.skills.length,
    },
    continueLearning,
    nextAction: recommended,
    enrolledCourses,
    catalogCourses,
    teachingCourses,
    certificates: certificates.map((c) => ({
      id: c.id,
      code: c.code,
      courseId: c.courseId,
      courseTitle: c.courseTitle,
      recipientName: c.recipientName,
      instructorName: c.instructorName,
      issuedAt: c.issuedAt.toISOString(),
    })),
    recentBookmarks: bookmarks,
    upcomingEvents: upcomingEvents.map((ev) => ({
      id: ev.id,
      title: ev.title,
      category: ev.category,
      startsAt: ev.startsAt.toISOString(),
      isOnline: ev.isOnline,
    })),
  };
}

export async function getCoursePlayerData(
  session: Session | null,
  courseIdOrSlug: string,
  requestedLessonId?: string | null
): Promise<{ ok: true; data: LmsCoursePlayerData } | { ok: false; status: number; error: string }> {
  const resolved = await resolveCourseAndAccess(session, courseIdOrSlug);
  if (!resolved.ok) return resolved;

  const { course, access } = resolved.data;
  const userId = session?.user?.id;

  const [dbModules, dbLessons, enrollment, progressRows, reviews, announcements, certificate, enrollmentCount] =
    await Promise.all([
      prisma.module.findMany({
        where: { courseId: course.id },
        orderBy: { order: "asc" },
      }),
      prisma.lesson.findMany({
        where: access.canManage ? { courseId: course.id } : { courseId: course.id, approvalStatus: "APPROVED" },
        orderBy: { order: "asc" },
        include: { author: { select: { name: true } } },
      }),
      userId
        ? prisma.enrollment.findUnique({
            where: { userId_courseId: { userId, courseId: course.id } },
            select: { lastLessonId: true },
          })
        : Promise.resolve(null),
      userId
        ? prisma.lessonProgress.findMany({
            where: { userId, lesson: { courseId: course.id } },
            select: { lessonId: true, completedAt: true, lastPositionSec: true, positionUpdatedAt: true },
          })
        : Promise.resolve([]),
      prisma.courseReview.findMany({
        where: { courseId: course.id },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, name: true, avatarUrl: true } } },
      }),
      prisma.courseAnnouncement.findMany({
        where: { courseId: course.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { author: { select: { name: true, avatarUrl: true } } },
      }),
      userId
        ? prisma.certificate.findUnique({
            where: { userId_courseId: { userId, courseId: course.id } },
          })
        : Promise.resolve(null),
      prisma.enrollment.count({ where: { courseId: course.id } }),
    ]);

  const completedSet = new Set(progressRows.filter((p) => p.completedAt !== null).map((p) => p.lessonId));
  const positionMap = new Map(progressRows.map((p) => [p.lessonId, p]));

  const toOutline = (l: (typeof dbLessons)[number]): LmsLessonOutlineItem => {
    const isApproved = l.approvalStatus === "APPROVED";
    const isAccessible = access.canViewContent || (l.isPreview && isApproved);
    return {
      id: l.id,
      moduleId: l.moduleId,
      title: l.title,
      summary: l.summary,
      durationMinutes: l.durationMinutes,
      estimatedMinutes: l.estimatedMinutes,
      order: l.order,
      isPreview: l.isPreview,
      hasVideo: !!l.videoUrl,
      lessonType: l.lessonType || (l.videoUrl ? "VIDEO" : "ARTICLE"),
      isAccessible,
      isCompleted: completedSet.has(l.id),
      approvalStatus: l.approvalStatus,
    };
  };

  // Group lessons by Module
  const moduleGroups: LmsModuleGroup[] = dbModules.map((m) => ({
    id: m.id,
    title: m.title,
    summary: m.summary,
    order: m.order,
    lessons: dbLessons.filter((l) => l.moduleId === m.id).map(toOutline),
  }));

  const moduleIdSet = new Set(dbModules.map((m) => m.id));
  const unassignedLessons = dbLessons.filter((l) => !l.moduleId || !moduleIdSet.has(l.moduleId));
  if (unassignedLessons.length > 0) {
    moduleGroups.push({
      id: "unassigned",
      title: dbModules.length > 0 ? "Additional Lessons" : "Course Curriculum",
      summary: null,
      order: moduleGroups.length,
      lessons: unassignedLessons.map(toOutline),
    });
  }

  // Flat ordered outline for prev/next navigation
  const flatOutline = moduleGroups.flatMap((m) => m.lessons);
  const flatDbById = new Map(dbLessons.map((l) => [l.id, l]));

  let targetOutline: LmsLessonOutlineItem | null = null;
  if (requestedLessonId) {
    const found = flatOutline.find((lesson) => lesson.id === requestedLessonId);
    if (!found) return { ok: false, status: 404, error: "Lesson not found" };
    if (!found.isAccessible) return { ok: false, status: 403, error: "Enroll in the course to open this lesson." };
    targetOutline = found;
  }
  if (!targetOutline) targetOutline = resumeLesson(flatOutline.filter((lesson) => lesson.isAccessible), completedSet, enrollment?.lastLessonId) ?? null;

  let activeLesson: LmsLessonDetail | null = null;
  let prevLessonId: string | null = null;
  let nextLessonId: string | null = null;

  if (targetOutline) {
    const idx = flatOutline.findIndex((l) => l.id === targetOutline!.id);
    prevLessonId = idx > 0 ? flatOutline[idx - 1].id : null;
    nextLessonId = idx >= 0 && idx < flatOutline.length - 1 ? flatOutline[idx + 1].id : null;

    const raw = flatDbById.get(targetOutline.id);
    if (raw) {
      const assignmentRow = userId
        ? await prisma.lessonAssignmentSubmission.findUnique({
            where: { userId_lessonId: { userId, lessonId: raw.id } },
          })
        : null;

      activeLesson = {
        id: raw.id,
        courseId: raw.courseId,
        moduleId: raw.moduleId,
        title: raw.title,
        summary: raw.summary,
        objective: raw.objective,
        content: raw.content,
        videoUrl: raw.videoUrl,
        durationMinutes: raw.durationMinutes,
        estimatedMinutes: raw.estimatedMinutes,
        difficulty: raw.difficulty,
        keyTakeaways: toStringArray(raw.keyTakeaways),
        commonMistakes: toStringArray(raw.commonMistakes),
        codeExample: raw.codeExample,
        resources: toResources(raw.resources),
        isPreview: raw.isPreview,
        position: idx + 1,
        isCompleted: completedSet.has(raw.id),
        generatedHtml: raw.generatedHtml,
        variants: (raw.variants as unknown as LessonVariants) ?? null,
        interactivity: parseInteractivity(raw.interactivity),
        authorName: raw.author?.name ?? course.instructor?.name ?? null,
        showAuthor: raw.showAuthor,
        lessonType: raw.lessonType || (raw.videoUrl ? "VIDEO" : "ARTICLE"),
        assignmentPrompt: raw.assignmentPrompt ?? null,
        lastPositionSec: positionMap.get(raw.id)?.lastPositionSec ?? 0,
        positionUpdatedAt: positionMap.get(raw.id)?.positionUpdatedAt?.toISOString() ?? null,
        assignmentSubmission: assignmentRow
          ? {
              id: assignmentRow.id,
              content: assignmentRow.content,
              repoUrl: assignmentRow.repoUrl,
              submittedAt: assignmentRow.submittedAt.toISOString(),
            }
          : null,
      };
    }
  }

  const totalLessons = flatOutline.length;
  const completedLessons = flatOutline.filter((l) => l.isCompleted).length;
  const progressPct = lessonTotals(totalLessons, completedLessons).percent;

  const ratingSum = reviews.reduce((s, r) => s + r.rating, 0);
  const ratingAvg = reviews.length > 0 ? Math.round((ratingSum / reviews.length) * 10) / 10 : 0;

  const formattedReviews = reviews.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.user.name,
    userAvatar: r.user.avatarUrl,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
  }));

  const userReview = userId ? formattedReviews.find((r) => r.userId === userId) ?? null : null;

  return {
    ok: true,
    data: {
      course: {
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
        syllabus: course.syllabus,
        content: access.canViewContent ? course.content : null,
        kind: course.kind,
        difficulty: course.difficulty,
        estimatedHours: course.estimatedHours,
        objectives: toStringArray(course.objectives),
        technologies: toStringArray(course.technologies),
        prerequisites: toStringArray(course.prerequisites),
        price: Number(course.price),
        isSubscriberOnly: course.isSubscriberOnly,
        isPasswordProtected: course.isPasswordProtected,
        pathTitle: course.path?.title ?? null,
        pathSlug: course.path?.slug ?? null,
        instructor: course.instructor,
        enrollmentCount,
        isEnrolled: access.isEnrolled,
        unlockedWithPassword: access.unlockedWithPassword,
        canViewContent: access.canViewContent,
        canManage: access.canManage,
        ratingAvg,
        reviewCount: reviews.length,
        completedLessons,
        totalLessons,
        progressPct,
        lastLessonId: enrollment?.lastLessonId ?? null,
        certificate: certificate
          ? {
              id: certificate.id,
              code: certificate.code,
              courseId: certificate.courseId,
              courseTitle: certificate.courseTitle,
              recipientName: certificate.recipientName,
              instructorName: certificate.instructorName,
              issuedAt: certificate.issuedAt.toISOString(),
            }
          : null,
      },
      modules: moduleGroups,
      activeLesson,
      prevLessonId,
      nextLessonId,
      reviews: formattedReviews,
      announcements: announcements.map((a) => ({
        id: a.id,
        title: a.title,
        body: a.body,
        authorName: a.author.name,
        authorAvatar: a.author.avatarUrl,
        createdAt: a.createdAt.toISOString(),
      })),
      userReview,
    },
  };
}

export async function getCourseAnalyticsData(courseId: string): Promise<LmsCourseAnalytics | null> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      lessons: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          title: true,
          module: { select: { title: true } },
          _count: { select: { progress: true, discussions: true } },
        },
      },
      _count: { select: { enrollments: true, certificates: true } },
    },
  });

  if (!course) return null;

  const [reviews, unansweredDiscussions, progressByUser] = await Promise.all([
    prisma.courseReview.findMany({ where: { courseId }, select: { rating: true } }),
    prisma.lessonDiscussion.count({
      where: { courseId, parentId: null, isAnswered: false },
    }),
    prisma.lessonProgress.groupBy({
      by: ["userId"],
      where: { lesson: { courseId }, completedAt: { not: null } },
      _count: { lessonId: true },
    }),
  ]);

  const totalLessons = course.lessons.length;
  const completedStudents =
    totalLessons > 0
      ? progressByUser.filter((p) => p._count.lessonId >= totalLessons).length
      : 0;
  const enrollmentCount = course._count.enrollments;
  const completionRatePct =
    enrollmentCount > 0 ? Math.round((completedStudents / enrollmentCount) * 100) : 0;

  const ratingAvg =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : 0;

  return {
    courseId: course.id,
    courseTitle: course.title,
    enrollmentCount,
    completionRatePct,
    completedStudents,
    certificatesIssued: course._count.certificates,
    ratingAvg,
    reviewCount: reviews.length,
    unansweredDiscussions,
    lessonStats: course.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      moduleTitle: l.module?.title ?? null,
      completedCount: l._count.progress,
      completionPct:
        enrollmentCount > 0 ? Math.min(100, Math.round((l._count.progress / enrollmentCount) * 100)) : 0,
      discussionCount: l._count.discussions,
    })),
  };
}
