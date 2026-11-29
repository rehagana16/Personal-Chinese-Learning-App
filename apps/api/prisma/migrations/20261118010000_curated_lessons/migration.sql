-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "lessonId" TEXT,
ADD COLUMN     "lessonPhase" TEXT,
ADD COLUMN     "lessonPracticePassed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lessonRound" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lessonStep" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lessonVersion" INTEGER;

-- AlterTable
ALTER TABLE "Rep" ADD COLUMN     "lessonChoiceOrder" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "lessonQuestionId" TEXT,
ADD COLUMN     "lessonRound" INTEGER;

-- CreateIndex
CREATE INDEX "Session_userId_lessonId_lessonPhase_completedAt_idx" ON "Session"("userId", "lessonId", "lessonPhase", "completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Rep_sessionId_lessonQuestionId_lessonRound_key" ON "Rep"("sessionId", "lessonQuestionId", "lessonRound");

