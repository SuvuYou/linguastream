import { Inject, Injectable } from "@nestjs/common";
import {
  SensePick,
  WORD_CONNECTIONS_PAGE_SIZE,
  type ConnectionDeleted,
  type WordConnection,
  type WordConnectionVideo,
  type WordConnections,
} from "@linguastream/contracts";
import type { StoredWord } from "../processing/analyse/analyse";
import { wordMarks } from "../search/marks";
import { WordConnectionsRepository, type ConnectionRow } from "./word-connections.repository";

export const REMOVED_VIDEOS_TITLE = "Removed videos";

function meaningOf(value: unknown): WordConnection["meaning"] {
  const parsed = SensePick.safeParse(value);
  if (!parsed.success) return null;
  const { entry_word, entry_pos, sense_index, gloss } = parsed.data;
  return { entry_word, entry_pos, sense_index, gloss };
}

function toConnection(row: ConnectionRow, lemma: string): WordConnection {
  const words = ((row.line?.words as StoredWord[] | null) ?? []).filter((w) => w.particle_of === undefined);
  return {
    id: row.id,
    start_ms: row.startMs,
    end_ms: row.endMs,
    sentence: row.sentence,
    translation: row.translation,
    marks: wordMarks(row.sentence, words, new Set([lemma])),
    meaning: meaningOf(row.meaning),
  };
}

@Injectable()
export class WordConnectionsService {
  constructor(@Inject(WordConnectionsRepository) private readonly repository: WordConnectionsRepository) {}

  async connections(userId: string, wordId: string, page: number): Promise<WordConnections | null> {
    const word = await this.repository.word(userId, wordId);
    if (!word) return null;
    const rows = await this.repository.connections(userId, word.id);
    const videos = await this.repository.videos(userId, [...new Set(rows.flatMap((r) => (r.videoId ? [r.videoId] : [])))]);
    const known = new Set(videos.map((v) => v.id));
    const groups: WordConnectionVideo[] = videos.map((video) => ({
      video_id: video.id,
      youtube_video_id: video.youtubeVideoId,
      title: video.title,
      channel_name: video.channelName,
      removed: false,
      connections: rows.filter((r) => r.videoId === video.id).map((r) => toConnection(r, word.lemma)),
    }));
    const removed = rows.filter((r) => !r.videoId || !known.has(r.videoId));
    if (removed.length > 0)
      groups.push({
        video_id: null,
        youtube_video_id: null,
        title: REMOVED_VIDEOS_TITLE,
        channel_name: null,
        removed: true,
        connections: removed.map((r) => toConnection(r, word.lemma)),
      });
    return {
      word_id: word.id,
      lemma: word.lemma,
      total: rows.length,
      page,
      page_size: WORD_CONNECTIONS_PAGE_SIZE,
      video_total: groups.length,
      videos: groups.slice(page * WORD_CONNECTIONS_PAGE_SIZE, (page + 1) * WORD_CONNECTIONS_PAGE_SIZE),
    };
  }

  async deleteConnection(userId: string, wordId: string, connectionId: string): Promise<ConnectionDeleted | null> {
    const left = await this.repository.deleteConnection(userId, wordId, connectionId);
    return left === null ? null : { word_id: wordId, connections: left };
  }
}
