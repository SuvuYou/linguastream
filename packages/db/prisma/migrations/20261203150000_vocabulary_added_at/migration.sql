-- When a word entered the user's vocabulary: first save or first status the user set (change 060, D-151).
ALTER TABLE "vocabulary_words" ADD COLUMN "added_at" TIMESTAMPTZ(6);

UPDATE "vocabulary_words"
SET "added_at" = COALESCE("saved_at", CASE WHEN "status_source" = 'manual' THEN "updated_at" END);

CREATE INDEX "vocabulary_words_user_id_added_at_idx" ON "vocabulary_words"("user_id", "added_at" DESC);
