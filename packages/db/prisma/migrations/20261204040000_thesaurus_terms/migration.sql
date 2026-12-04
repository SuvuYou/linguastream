CREATE TABLE "thesaurus_terms" (
    "id" SERIAL NOT NULL,
    "language" TEXT NOT NULL,
    "synset" INTEGER NOT NULL,
    "word" TEXT NOT NULL,
    "word_lower" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "thesaurus_terms_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "thesaurus_terms_language_word_lower_idx" ON "thesaurus_terms"("language", "word_lower");
CREATE INDEX "thesaurus_terms_language_synset_idx" ON "thesaurus_terms"("language", "synset");
