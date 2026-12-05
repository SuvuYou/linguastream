-- AlterTable
ALTER TABLE "connections" ADD COLUMN     "next_line_id" UUID;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_next_line_id_fkey" FOREIGN KEY ("next_line_id") REFERENCES "lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
