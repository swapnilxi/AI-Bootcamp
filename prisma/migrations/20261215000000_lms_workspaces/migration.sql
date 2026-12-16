-- CreateTable
CREATE TABLE "SimulationRun" (
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("userId", "slug"),
    CONSTRAINT "SimulationRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SimulationTaskWork" (
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "demoUrl" TEXT,
    "repoUrl" TEXT,
    "attachment" BLOB,
    "attachmentName" TEXT,
    "submittedAt" DATETIME,
    "feedback" TEXT,
    "reviewedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("userId", "slug", "taskId"),
    CONSTRAINT "SimulationTaskWork_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LmsCredentialAttempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LmsCredentialAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LmsCredential" (
    "code" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "issuedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LmsCredential_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LmsLearningInterval" (
    "userId" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL,

    PRIMARY KEY ("userId", "startedAt"),
    CONSTRAINT "LmsLearningInterval_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Add project review and deliverable fields without rebuilding existing rows.
ALTER TABLE "ProjectSubmission" ADD COLUMN "checklist" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "ProjectSubmission" ADD COLUMN "attachment" BLOB;
ALTER TABLE "ProjectSubmission" ADD COLUMN "attachmentName" TEXT;
ALTER TABLE "ProjectSubmission" ADD COLUMN "feedback" TEXT;
ALTER TABLE "ProjectSubmission" ADD COLUMN "reviewedAt" DATETIME;

-- CreateIndex
CREATE INDEX "SimulationTaskWork_slug_submittedAt_idx" ON "SimulationTaskWork"("slug", "submittedAt");

-- CreateIndex
CREATE INDEX "LmsCredentialAttempt_userId_slug_createdAt_idx" ON "LmsCredentialAttempt"("userId", "slug", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "LmsCredential_userId_slug_key" ON "LmsCredential"("userId", "slug");

