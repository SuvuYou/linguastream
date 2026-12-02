-- AlterTable
ALTER TABLE "vocabulary_words" ADD COLUMN "sense_translations" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "cards" ADD COLUMN "front_connection_id" UUID;

-- AddForeignKey
ALTER TABLE "cards" ADD CONSTRAINT "cards_front_connection_id_fkey" FOREIGN KEY ("front_connection_id") REFERENCES "connections"("id") ON DELETE SET NULL ON UPDATE CASCADE;
