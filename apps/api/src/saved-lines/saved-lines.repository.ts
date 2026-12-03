import { Injectable } from "@nestjs/common";
import type { SavedLine } from "@linguastream/contracts";
import { db } from "@linguastream/db";

type Row = {
  id: string;
  videoId: string;
  lineId: string | null;
  startMs: number;
  endMs: number;
  text: string;
  translation: string | null;
  createdAt: Date;
};

const toSavedLine = (row: Row): SavedLine => ({
  id: row.id,
  video_id: row.videoId,
  line_id: row.lineId,
  start_ms: row.startMs,
  end_ms: row.endMs,
  text: row.text,
  translation: row.translation,
  created_at: row.createdAt.toISOString(),
});

@Injectable()
export class SavedLinesRepository {
  async list(userId: string, videoId: string): Promise<SavedLine[]> {
    const rows = await db.savedLine.findMany({
      where: { userId, videoId },
      orderBy: [{ startMs: "asc" }, { createdAt: "asc" }],
    });
    return rows.map(toSavedLine);
  }

  async save(userId: string, videoId: string, index: number): Promise<SavedLine | null> {
    const track = await db.track.findFirst({
      where: { videoId, status: "ready", video: { userId } },
      orderBy: { createdAt: "desc" },
      select: {
        video: { select: { user: { select: { nativeLanguage: true } } } },
        lines: {
          where: { index },
          select: {
            id: true,
            startMs: true,
            endMs: true,
            text: true,
            translations: {
              where: { translation: { status: "ready" } },
              select: { text: true, translation: { select: { language: true } } },
            },
          },
        },
      },
    });
    const line = track?.lines[0];
    if (!track || !line) return null;
    const nativeLanguage = track.video.user.nativeLanguage;
    const row = await db.savedLine.upsert({
      where: { userId_lineId: { userId, lineId: line.id } },
      update: {},
      create: {
        userId,
        videoId,
        lineId: line.id,
        startMs: line.startMs,
        endMs: line.endMs,
        text: line.text,
        translation: line.translations.find((t) => t.translation.language === nativeLanguage)?.text ?? null,
      },
    });
    return toSavedLine(row);
  }

  async delete(userId: string, savedLineId: string): Promise<boolean> {
    const { count } = await db.savedLine.deleteMany({ where: { id: savedLineId, userId } });
    return count > 0;
  }
}
