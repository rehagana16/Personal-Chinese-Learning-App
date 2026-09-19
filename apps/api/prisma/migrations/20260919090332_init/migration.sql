-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Atom" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "track" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "meaning" TEXT,
    "pinyin" TEXT,
    "mnemonic" TEXT,

    CONSTRAINT "Atom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Composition" (
    "id" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "layout" TEXT NOT NULL,
    "requiredSkills" TEXT[],

    CONSTRAINT "Composition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewState" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "atomId" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "stability" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "intervalDays" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3),
    "reps" INTEGER NOT NULL DEFAULT 0,
    "verifiedSuccesses" INTEGER NOT NULL DEFAULT 0,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Atom_kind_idx" ON "Atom"("kind");

-- CreateIndex
CREATE INDEX "Atom_track_idx" ON "Atom"("track");

-- CreateIndex
CREATE INDEX "Composition_childId_idx" ON "Composition"("childId");

-- CreateIndex
CREATE UNIQUE INDEX "Composition_parentId_slotIndex_key" ON "Composition"("parentId", "slotIndex");

-- CreateIndex
CREATE INDEX "ReviewState_userId_dueAt_idx" ON "ReviewState"("userId", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewState_userId_atomId_skill_key" ON "ReviewState"("userId", "atomId", "skill");

-- AddForeignKey
ALTER TABLE "Composition" ADD CONSTRAINT "Composition_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Atom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Composition" ADD CONSTRAINT "Composition_childId_fkey" FOREIGN KEY ("childId") REFERENCES "Atom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewState" ADD CONSTRAINT "ReviewState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewState" ADD CONSTRAINT "ReviewState_atomId_fkey" FOREIGN KEY ("atomId") REFERENCES "Atom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
