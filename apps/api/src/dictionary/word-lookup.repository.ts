import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import type { StoredWord } from "../processing/analyse/analyse";

export interface NearbyLine {
  index: number;
  lineId: string;
  startMs: number;
  endMs: number;
  text: string;
  translation: string | null;
  words: StoredWord[];
}

export interface LookupLine {
  lineId: string;
  startMs: number;
  endMs: number;
  youtubeVideoId: string;
  videoTitle: string;
  language: string;
  nativeLanguage: string;
  text: string;
  translation: string | null;
  words: StoredWord[];
  nearbyWords: StoredWord[];
  nearbyLines: NearbyLine[];
}

export interface UseLine {
  index: number;
  startMs: number;
  text: string;
  words: StoredWord[];
}

@Injectable()
export class WordLookupRepository {
  async linesWithLemma(userId: string, videoId: string, lemma: string): Promise<UseLine[] | null> {
    const track = await db.track.findFirst({
      where: { videoId, status: "ready", video: { userId } },
      orderBy: { createdAt: "desc" },
      select: {
        lines: {
          where: { lemmas: { has: lemma } },
          orderBy: { index: "asc" },
          select: { index: true, startMs: true, text: true, words: true },
        },
      },
    });
    if (!track) return null;
    return track.lines.map((line) => ({
      index: line.index,
      startMs: line.startMs,
      text: line.text,
      words: (line.words as unknown as StoredWord[] | null) ?? [],
    }));
  }

  async line(userId: string, videoId: string, index: number): Promise<LookupLine | null> {
    const track = await db.track.findFirst({
      where: { videoId, status: "ready", video: { userId } },
      orderBy: { createdAt: "desc" },
      select: {
        language: true,
        video: { select: { youtubeVideoId: true, title: true, user: { select: { nativeLanguage: true } } } },
        lines: {
          where: { index: { in: [index - 1, index, index + 1] } },
          select: {
            index: true,
            id: true,
            startMs: true,
            endMs: true,
            text: true,
            words: true,
            translations: {
              where: { translation: { status: "ready" } },
              select: { text: true, translation: { select: { language: true } } },
            },
          },
        },
      },
    });
    const line = track?.lines.find((l) => l.index === index);
    if (!track || !line) return null;
    const nativeLanguage = track.video.user.nativeLanguage;
    return {
      lineId: line.id,
      startMs: line.startMs,
      endMs: line.endMs,
      youtubeVideoId: track.video.youtubeVideoId,
      videoTitle: track.video.title,
      language: track.language,
      nativeLanguage,
      text: line.text,
      translation: line.translations.find((t) => t.translation.language === nativeLanguage)?.text ?? null,
      words: (line.words as unknown as StoredWord[] | null) ?? [],
      nearbyWords: track.lines
        .filter((l) => l.index !== index)
        .flatMap((l) => (l.words as unknown as StoredWord[] | null) ?? []),
      nearbyLines: track.lines
        .filter((l) => l.index !== index)
        .map((l) => ({
          index: l.index,
          lineId: l.id,
          startMs: l.startMs,
          endMs: l.endMs,
          text: l.text,
          translation: l.translations.find((t) => t.translation.language === nativeLanguage)?.text ?? null,
          words: (l.words as unknown as StoredWord[] | null) ?? [],
        })),
    };
  }
}
