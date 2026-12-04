-- CreateTable
CREATE TABLE "usage_notes" (
    "language" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "pos" TEXT NOT NULL,
    "gloss" TEXT NOT NULL,
    "target_language" TEXT NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usage_notes_pkey" PRIMARY KEY ("language","word","pos","gloss","target_language")
);
