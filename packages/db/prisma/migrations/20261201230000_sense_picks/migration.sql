-- CreateEnum
CREATE TYPE "sense_source" AS ENUM ('ai', 'user');

-- CreateTable
CREATE TABLE "sense_picks" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "language" TEXT NOT NULL,
    "lemma" TEXT NOT NULL,
    "sentence_hash" TEXT NOT NULL,
    "entry_word" TEXT NOT NULL,
    "entry_pos" TEXT NOT NULL,
    "sense_index" INTEGER NOT NULL,
    "gloss" TEXT,
    "source" "sense_source" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sense_picks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sense_picks_user_id_language_lemma_sentence_hash_key" ON "sense_picks"("user_id", "language", "lemma", "sentence_hash");

-- AddForeignKey
ALTER TABLE "sense_picks" ADD CONSTRAINT "sense_picks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
