import { Inject, Injectable } from "@nestjs/common";
import {
  SensePick,
  WORD_PLACES_PAGE_SIZE,
  type ConnectionDeleted,
  type TextRange,
  type WordPlace,
  type WordPlaceVideo,
  type WordPlaces,
} from "@linguastream/contracts";
import { sentenceHash } from "../dictionary/sense.service";
import type { StoredWord } from "../processing/analyse/analyse";
import { isCountedWord } from "../processing/index/lemma-counts";
import { wordMarks } from "../search/marks";
import type { LineHitRow, PlaceLineRow } from "./word-places.sql";
import { WordPlacesRepository, type ConnectionRow, type PlaceVideoRow } from "./word-places.repository";

export const REMOVED_VIDEOS_TITLE = "Removed videos";

type Group =
  | { video: PlaceVideoRow; hits: LineHitRow[]; orphans: ConnectionRow[] }
  | { video: null; hits: []; orphans: ConnectionRow[] };

const placeKey = (videoId: string | null, startMs: number, text: string) => `${videoId}|${startMs}|${text}`;

function marksOf(text: string, words: unknown, lemma: string): TextRange[] {
  const stored = ((words as StoredWord[] | null) ?? []).filter((w) => w.particle_of === undefined);
  return wordMarks(text, stored, new Set([lemma]));
}

function firstI(words: unknown, lemma: string): number | null {
  return ((words as StoredWord[] | null) ?? []).find((w) => isCountedWord(w) && w.lemma === lemma)?.i ?? null;
}

function meaningOf(value: unknown): WordPlace["meaning"] {
  const parsed = SensePick.safeParse(value);
  if (!parsed.success) return null;
  const { entry_word, entry_pos, sense_index, gloss } = parsed.data;
  return { entry_word, entry_pos, sense_index, gloss };
}

@Injectable()
export class WordPlacesService {
  constructor(@Inject(WordPlacesRepository) private readonly repository: WordPlacesRepository) {}

  async places(userId: string, wordId: string, page: number, onCardOnly = false): Promise<WordPlaces | null> {
    const word = await this.repository.word(userId, wordId);
    if (!word) return null;
    const [hits, connections] = await Promise.all([
      this.repository.lineHits(userId, word.lemma),
      this.repository.connections(userId, word.id),
    ]);

    const hitLines = new Set(hits.map((h) => h.lineId));
    const hitByKey = new Map(hits.map((h) => [placeKey(h.videoId, h.startMs, h.text), h.lineId]));
    const onCard = new Map<string, ConnectionRow>();
    const orphans: ConnectionRow[] = [];
    for (const connection of connections) {
      const lineId =
        connection.lineId && hitLines.has(connection.lineId)
          ? connection.lineId
          : hitByKey.get(placeKey(connection.videoId, connection.startMs, connection.sentence));
      if (lineId && !onCard.has(lineId)) onCard.set(lineId, connection);
      else orphans.push(connection);
    }

    const videoIds = [...new Set([...hits.map((h) => h.videoId), ...orphans.flatMap((c) => (c.videoId ? [c.videoId] : []))])];
    const videos = await this.repository.videos(userId, videoIds);
    const known = new Set(videos.map((v) => v.id));
    const groups: Group[] = videos
      .map((video) => ({
        video,
        hits: hits.filter((h) => h.videoId === video.id && (!onCardOnly || onCard.has(h.lineId))),
        orphans: orphans.filter((c) => c.videoId === video.id),
      }))
      .filter((group) => group.hits.length + group.orphans.length > 0);
    const removed = orphans.filter((c) => !c.videoId || !known.has(c.videoId));
    if (removed.length > 0) groups.push({ video: null, hits: [], orphans: removed });

    const shown = groups.slice(page * WORD_PLACES_PAGE_SIZE, (page + 1) * WORD_PLACES_PAGE_SIZE);
    const lines = new Map(
      (await this.repository.lines(userId, shown.flatMap((g) => g.hits.map((h) => h.lineId)), word.nativeLanguage)).map((l) => [l.id, l]),
    );
    const unsaved = [...lines.values()].filter((l) => !onCard.has(l.id));
    const picks = new Map(
      (
        await this.repository.cachedPicks(userId, word.language, word.lemma, [...new Set(unsaved.map((l) => sentenceHash(l.text)))])
      ).map((p) => [p.sentenceHash, { entry_word: p.entryWord, entry_pos: p.entryPos, sense_index: p.senseIndex, gloss: p.gloss }]),
    );

    const linePlace = (line: PlaceLineRow): WordPlace => {
      const connection = onCard.get(line.id);
      return {
        connection_id: connection?.id ?? null,
        line_index: line.index,
        i: firstI(line.words, word.lemma),
        start_ms: line.startMs,
        end_ms: line.endMs,
        sentence: line.text,
        translation: line.translation ?? connection?.translation ?? null,
        marks: marksOf(line.text, line.words, word.lemma),
        meaning: connection ? meaningOf(connection.meaning) : (picks.get(sentenceHash(line.text)) ?? null),
        on_card: connection !== undefined,
      };
    };
    const connectionPlace = (connection: ConnectionRow): WordPlace => ({
      connection_id: connection.id,
      line_index: null,
      i: null,
      start_ms: connection.startMs,
      end_ms: connection.endMs,
      sentence: connection.sentence,
      translation: connection.translation,
      marks: marksOf(connection.sentence, connection.line?.words, word.lemma),
      meaning: meaningOf(connection.meaning),
      on_card: true,
    });

    return {
      word_id: word.id,
      lemma: word.lemma,
      totals: { places: hits.length + orphans.length, videos: videos.length, on_card: connections.length },
      page,
      page_size: WORD_PLACES_PAGE_SIZE,
      video_total: groups.length,
      videos: shown.map(
        (group): WordPlaceVideo => ({
          video_id: group.video?.id ?? null,
          youtube_video_id: group.video?.youtubeVideoId ?? null,
          title: group.video?.title ?? REMOVED_VIDEOS_TITLE,
          channel_name: group.video?.channelName ?? null,
          removed: group.video === null,
          places: [
            ...group.hits.flatMap((h) => {
              const line = lines.get(h.lineId);
              return line ? [linePlace(line)] : [];
            }),
            ...group.orphans.map(connectionPlace),
          ].sort((a, b) => a.start_ms - b.start_ms),
        }),
      ),
    };
  }

  async deleteConnection(userId: string, wordId: string, connectionId: string): Promise<ConnectionDeleted | null> {
    const left = await this.repository.deleteConnection(userId, wordId, connectionId);
    return left === null ? null : { word_id: wordId, on_card: left };
  }
}
