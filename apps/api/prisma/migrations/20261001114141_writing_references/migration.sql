-- CreateTable
CREATE TABLE "WritingReference" (
    "atomId" TEXT NOT NULL,
    "ownerAtomId" TEXT NOT NULL,
    "strokeIndices" INTEGER[],
    "decompositionPath" INTEGER[],
    "contentDigest" TEXT NOT NULL,
    "sourceHashes" JSONB NOT NULL,
    "derivationVersion" INTEGER NOT NULL,
    "referenceFingerprint" TEXT NOT NULL,

    CONSTRAINT "WritingReference_pkey" PRIMARY KEY ("atomId")
);

-- CreateIndex
CREATE INDEX "WritingReference_ownerAtomId_idx" ON "WritingReference"("ownerAtomId");

-- AddForeignKey
ALTER TABLE "WritingReference" ADD CONSTRAINT "WritingReference_atomId_fkey" FOREIGN KEY ("atomId") REFERENCES "Atom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WritingReference" ADD CONSTRAINT "WritingReference_ownerAtomId_fkey" FOREIGN KEY ("ownerAtomId") REFERENCES "Atom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
