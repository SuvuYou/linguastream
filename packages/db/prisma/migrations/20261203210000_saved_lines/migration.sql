CREATE TABLE "saved_lines" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "video_id" UUID NOT NULL,
    "line_id" UUID,
    "start_ms" INTEGER NOT NULL,
    "end_ms" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "translation" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_lines_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "saved_lines_video_id_idx" ON "saved_lines"("video_id");

CREATE INDEX "saved_lines_line_id_idx" ON "saved_lines"("line_id");

CREATE UNIQUE INDEX "saved_lines_user_id_line_id_key" ON "saved_lines"("user_id", "line_id");

ALTER TABLE "saved_lines" ADD CONSTRAINT "saved_lines_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "saved_lines" ADD CONSTRAINT "saved_lines_video_id_fkey" FOREIGN KEY ("video_id") REFERENCES "videos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "saved_lines" ADD CONSTRAINT "saved_lines_line_id_fkey" FOREIGN KEY ("line_id") REFERENCES "lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
