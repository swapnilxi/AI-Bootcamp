ALTER TABLE "LessonProgress" ADD COLUMN "positionUpdatedAt" DATETIME;

CREATE TABLE "LmsAnalyticsEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "properties" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LmsAnalyticsEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "LmsAnalyticsEvent_name_createdAt_idx" ON "LmsAnalyticsEvent"("name", "createdAt");
CREATE INDEX "LmsAnalyticsEvent_userId_createdAt_idx" ON "LmsAnalyticsEvent"("userId", "createdAt");
