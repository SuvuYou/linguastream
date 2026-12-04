ALTER TABLE "dictionary_entries" DROP COLUMN "etymology";
ALTER TABLE "dictionary_entries" ADD COLUMN "construction" JSONB;
