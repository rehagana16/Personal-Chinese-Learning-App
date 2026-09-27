-- Existing atoms and progress remain valid: new media and geometry are nullable.
ALTER TABLE "Atom"
ADD COLUMN "mnemonicReviewed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "strokePaths" JSONB,
ADD COLUMN "strokeMedians" JSONB,
ADD COLUMN "audioBasename" TEXT;

ALTER TABLE "Atom" ADD CONSTRAINT "Atom_audioBasename_safe_check"
CHECK (
    "audioBasename" IS NULL OR (
        length("audioBasename") BETWEEN 1 AND 128
        AND "audioBasename" ~ '^[A-Za-z0-9][A-Za-z0-9_-]*$'
        AND lower("audioBasename") !~ '^(con|prn|aux|nul|com[1-9]|lpt[1-9])$'
    )
);

CREATE TABLE "ContentVersion" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "activeGraphDigest" TEXT,
    "sourceHashes" JSONB NOT NULL DEFAULT '{}',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentVersion_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ContentVersion_singleton_check" CHECK ("id" = 1)
);

INSERT INTO "ContentVersion" ("id", "activeGraphDigest", "sourceHashes", "updatedAt")
VALUES (1, NULL, '{}'::jsonb, CURRENT_TIMESTAMP);
