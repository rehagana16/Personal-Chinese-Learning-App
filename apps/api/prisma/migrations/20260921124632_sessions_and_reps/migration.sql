-- AlterTable
ALTER TABLE "ReviewState" ADD COLUMN     "fsrsState" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastReviewAt" TIMESTAMP(3),
ADD COLUMN     "learningSteps" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalReps" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rep" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "atomId" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "drill" TEXT NOT NULL,
    "isNew" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "correct" BOOLEAN,
    "rating" TEXT,
    "provenance" TEXT,
    "answeredAt" TIMESTAMP(3),
    "dayKey" TEXT,

    CONSTRAINT "Rep_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Session_userId_completedAt_idx" ON "Session"("userId", "completedAt");

-- CreateIndex
CREATE INDEX "Rep_sessionId_status_idx" ON "Rep"("sessionId", "status");

-- CreateIndex
CREATE INDEX "Rep_dayKey_idx" ON "Rep"("dayKey");

-- CreateIndex
CREATE UNIQUE INDEX "Rep_sessionId_position_key" ON "Rep"("sessionId", "position");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rep" ADD CONSTRAINT "Rep_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rep" ADD CONSTRAINT "Rep_atomId_fkey" FOREIGN KEY ("atomId") REFERENCES "Atom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
