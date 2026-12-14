ALTER TABLE "User" ADD COLUMN "googleSubject" TEXT;
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX "User_googleSubject_key" ON "User"("googleSubject");
