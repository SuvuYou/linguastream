ALTER TABLE "dictionary_entries" ADD COLUMN "ipa" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "dictionary_entries" ADD COLUMN "syllables" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "dictionary_entries" ADD COLUMN "etymology" TEXT;
ALTER TABLE "dictionary_entries" ADD COLUMN "relations" JSONB NOT NULL DEFAULT '{}';
