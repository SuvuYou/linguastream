import { connectionWords } from "../vocabulary/connection-words";
import { Inject, Injectable } from "@nestjs/common";
import {
  NOTEBOOK_PAGE_SIZE,
  type GrammarGender,
  type GrammarPos,
  type NotebookPage,
  type NotebookSort,
  type NotebookWord,
  type VerbFeature,
  type WordStatus,
} from "@linguastream/contracts";
import { DictionaryRepository, glossKey } from "../dictionary/dictionary.repository";
import { glossKeyOf, pickEntry, shortGloss } from "../dictionary/word-pack";
import { wordMarks } from "../search/marks";
import { NotebookRepository, type NotebookWordRow } from "./notebook.repository";

export interface NotebookQuery {
  status?: WordStatus;
  video?: string;
  list?: string;
  saved?: "yes" | "no";
  q?: string;
  from?: string;
  to?: string;
  pos?: GrammarPos;
  gender?: GrammarGender;
  verb?: VerbFeature;
  sort: NotebookSort;
  page: number;
}

const STATUSES: WordStatus[] = ["unknown", "learning", "known", "ignored"];

interface Meaning {
  pos: string | null;
  gloss: string | null;
  gloss_language: string | null;
  gloss_own: boolean;
}

@Injectable()
export class NotebookService {
  constructor(
    @Inject(NotebookRepository) private readonly repository: NotebookRepository,
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
  ) {}

  async list(userId: string, query: NotebookQuery): Promise<NotebookPage> {
    const languages = await this.repository.languages(userId);
    const language = languages?.learningLanguage ?? "de";
    const filters = {
      userId,
      video: query.video,
      list: query.list,
      saved: query.saved,
      q: query.q || undefined,
      from: query.from,
      to: query.to,
      pos: query.pos,
      gender: query.gender,
      verb: query.verb,
    };
    const [rows, counts, vocabularyTotal, lists, video] = await Promise.all([
      this.repository.page({
        ...filters,
        status: query.status,
        sort: query.sort,
        limit: NOTEBOOK_PAGE_SIZE,
        offset: query.page * NOTEBOOK_PAGE_SIZE,
      }),
      this.repository.counts(filters),
      this.repository.vocabularyTotal(userId, language),
      this.repository.lists(userId, language),
      query.video ? this.repository.video(userId, query.video) : null,
    ]);
    const words = new Map((await this.repository.words(userId, rows.map((r) => r.id))).map((w) => [w.id, w]));
    const ordered = rows.flatMap((row) => {
      const word = words.get(row.id);
      return word ? [{ word, rank: row.rank }] : [];
    });
    const meanings = await this.meanings(language, languages?.nativeLanguage ?? "en", ordered.map((o) => o.word));
    return {
      items: ordered.map(({ word, rank }) => toItem(word, rank, meanings.get(word.id)!)),
      page: query.page,
      page_size: NOTEBOOK_PAGE_SIZE,
      total: rows[0]?.total ?? 0,
      counts: {
        all: STATUSES.reduce((sum, s) => sum + (counts.get(s) ?? 0), 0),
        unknown: counts.get("unknown") ?? 0,
        learning: counts.get("learning") ?? 0,
        known: counts.get("known") ?? 0,
        ignored: counts.get("ignored") ?? 0,
      },
      vocabulary_total: vocabularyTotal,
      video: video && {
        id: video.id,
        title: video.title,
        youtube_video_id: video.youtubeVideoId,
        channel_name: video.channelName,
      },
      lists: lists.map(({ _count, ...list }) => ({ ...list, count: _count.words })),
    };
  }

  async meanings(
    language: string,
    native: string,
    words: Pick<NotebookWordRow, "id" | "lemma" | "ownTranslation">[],
  ): Promise<Map<string, Meaning>> {
    const lemmas = words.map((w) => w.lemma);
    const entries = await this.dictionary.entries(language, lemmas);
    const picked = new Map(words.map((w) => [w.id, pickEntry(w.lemma, entries.get(w.lemma.toLowerCase()) ?? [])]));
    const keys = [...picked.values()].flatMap((e) => (e?.firstGloss ? [glossKeyOf(e)] : []));
    const [translations, ai] = await Promise.all([
      native === "en" || keys.length === 0 ? new Map<string, string>() : this.dictionary.glossTranslations(language, native, keys),
      this.dictionary.aiWords(
        language,
        native,
        words.filter((w) => !picked.get(w.id)?.firstGloss).map((w) => w.lemma),
      ),
    ]);
    return new Map(
      words.map((word): [string, Meaning] => {
        const entry = picked.get(word.id) ?? null;
        const aiWord = ai.get(word.lemma);
        const pos = entry?.pos ?? aiWord?.pos ?? null;
        if (word.ownTranslation)
          return [word.id, { pos, gloss: word.ownTranslation, gloss_language: native, gloss_own: true }];
        if (entry?.firstGloss) {
          const translated = translations.get(glossKey(glossKeyOf(entry)));
          return [
            word.id,
            { pos, gloss: translated ?? shortGloss(entry.firstGloss), gloss_language: translated ? native : "en", gloss_own: false },
          ];
        }
        if (aiWord?.gloss) return [word.id, { pos, gloss: aiWord.gloss, gloss_language: native, gloss_own: false }];
        return [word.id, { pos, gloss: null, gloss_language: null, gloss_own: false }];
      }),
    );
  }
}

function toItem(word: NotebookWordRow, rank: number | null, meaning: Meaning): NotebookWord {
  const latest = word.connections[0];
  const lineWords = latest ? connectionWords(latest) : [];
  return {
    word_id: word.id,
    lemma: word.lemma,
    status: word.status,
    ...meaning,
    rank,
    added_at: (word.addedAt ?? new Date(0)).toISOString(),
    connections: word._count.connections,
    latest: latest
      ? {
          id: latest.id,
          video_id: latest.videoId,
          youtube_video_id: latest.youtubeVideoId,
          video_title: latest.videoTitle,
          start_ms: latest.startMs,
          sentence: latest.sentence,
          marks: wordMarks(latest.sentence, lineWords, new Set([word.lemma])),
        }
      : null,
    lists: word.decks.map((d) => d.deck),
  };
}
