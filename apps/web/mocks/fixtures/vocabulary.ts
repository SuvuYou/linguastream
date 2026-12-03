import {
  WORD_CONNECTIONS_PAGE_SIZE,
  type ConnectionDeleted,
  type ReviewConnection,
  type UpdateVocabularyWord,
  type VocabularyWordDetail,
  type WordConnectionVideo,
  type WordConnections,
} from "@linguastream/contracts";
import { mockNotebookWord } from "./notebook";
import { MOCK_REVIEW_CARDS, MOCK_REVIEW_EXTRA_PLACES } from "./review";
import { mockVideos } from "./watch";
import { mockPersonal, mockSavedLemma, mockSavedPlaces, mockWordStatus, setMockPersonal, unsaveMockPlace } from "./words";

let edits = new Map<string, Omit<VocabularyWordDetail, "places" | "places_total" | "language" | "lemma" | "status">>();
let placeIds = new Map<string, string>();

export function resetMockVocabulary() {
  edits = new Map();
  placeIds = new Map();
}

function placeId(key: string): string {
  let id = placeIds.get(key);
  if (!id) {
    id = `0190f3c2-7d1a-7c00-8d00-${String(placeIds.size + 1).padStart(12, "0")}`;
    placeIds.set(key, id);
  }
  return id;
}

function placeOf(key: string, lemma: string): ReviewConnection | null {
  const [videoId, index] = key.split(":");
  const entry = mockVideos[videoId!];
  const line = entry?.lines.find((l) => l.index === Number(index));
  if (!entry || !line) return null;
  return {
    id: placeId(key),
    video_id: entry.video.id,
    youtube_video_id: entry.video.youtube_video_id,
    video_title: entry.video.title,
    start_ms: line.start_ms,
    end_ms: line.end_ms,
    sentence: line.text,
    translation: line.translation,
    pos: null,
    highlight: line.words.filter((w) => w.lemma === lemma).map((w) => w.text),
    meaning: null,
  };
}

export function mockVocabularyWord(wordId: string): VocabularyWordDetail | undefined {
  const card = MOCK_REVIEW_CARDS.find((c) => c.word.id === wordId);
  if (card) {
    const base = edits.get(wordId) ?? {
      word_id: wordId,
      own_translation: card.word.own_translation,
      sense_translations: card.word.sense_translations,
      note: card.word.note,
      front_connection_id: null,
    };
    const places = [card.front, ...(MOCK_REVIEW_EXTRA_PLACES[wordId] ?? [])].flatMap((place) => place ?? []);
    return { ...base, language: "de", lemma: card.word.lemma, status: card.word.status, places, places_total: places.length };
  }
  const lemma = mockSavedLemma(wordId);
  if (!lemma) {
    const word = mockNotebookWord(wordId);
    if (!word) return undefined;
    const base = edits.get(wordId) ?? {
      word_id: wordId,
      own_translation: word.gloss_own ? word.gloss : null,
      sense_translations: [],
      note: null,
      front_connection_id: null,
    };
    return { ...base, language: "de", lemma: word.lemma, status: word.status, places: [], places_total: word.connections };
  }
  const places = mockSavedPlaces(lemma).flatMap((key) => placeOf(key, lemma) ?? []);
  return {
    ...mockPersonal(lemma)!,
    front_connection_id: edits.get(wordId)?.front_connection_id ?? null,
    language: "de",
    lemma,
    status: mockWordStatus(lemma),
    places,
    places_total: places.length,
  };
}

export function mockUpdateVocabularyWord(wordId: string, body: UpdateVocabularyWord): VocabularyWordDetail | undefined {
  const current = mockVocabularyWord(wordId);
  if (!current) return undefined;
  let senses = current.sense_translations;
  if (body.sense_translation) {
    const { text, ...sense } = body.sense_translation;
    senses = senses.filter(
      (t) => !(t.entry_word === sense.entry_word && t.entry_pos === sense.entry_pos && t.sense_index === sense.sense_index),
    );
    if (text) senses = [...senses, { ...sense, text }];
  }
  const next = {
    word_id: wordId,
    own_translation: body.own_translation !== undefined ? body.own_translation || null : current.own_translation,
    note: body.note !== undefined ? body.note || null : current.note,
    sense_translations: senses,
    front_connection_id: body.front_connection_id !== undefined ? body.front_connection_id : current.front_connection_id,
  };
  edits.set(wordId, next);
  if (mockSavedLemma(wordId))
    setMockPersonal({
      word_id: wordId,
      own_translation: next.own_translation,
      sense_translations: next.sense_translations,
      note: next.note,
    });
  return mockVocabularyWord(wordId);
}

function lemmaOfWord(wordId: string): string | undefined {
  return MOCK_REVIEW_CARDS.find((c) => c.word.id === wordId)?.word.lemma ?? mockSavedLemma(wordId);
}

const bare = (text: string) => text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

export function mockWordConnections(wordId: string, page: number): WordConnections | undefined {
  const lemma = lemmaOfWord(wordId);
  if (!lemma) return undefined;
  const saved = new Set(mockSavedPlaces(lemma));
  const groups: WordConnectionVideo[] = Object.values(mockVideos).flatMap(({ video, lines }) => {
    const connections = lines.flatMap((line) => {
      const key = `${video.id}:${line.index}`;
      if (!saved.has(key)) return [];
      let cursor = 0;
      const marks = line.words.flatMap((w) => {
        const at = line.text.indexOf(w.text, cursor);
        cursor = at + w.text.length;
        if (w.lemma !== lemma) return [];
        const start = at + w.text.indexOf(bare(w.text));
        return [{ start, end: start + bare(w.text).length }];
      });
      return [
        {
          id: placeId(key),
          start_ms: line.start_ms,
          end_ms: line.end_ms,
          sentence: line.text,
          translation: line.translation,
          marks,
          meaning: null,
        },
      ];
    });
    return connections.length
      ? [{ video_id: video.id, youtube_video_id: video.youtube_video_id, title: video.title, channel_name: video.channel_name ?? null, removed: false, connections }]
      : [];
  });
  return {
    word_id: wordId,
    lemma,
    total: saved.size,
    page,
    page_size: WORD_CONNECTIONS_PAGE_SIZE,
    video_total: groups.length,
    videos: groups.slice(page * WORD_CONNECTIONS_PAGE_SIZE, (page + 1) * WORD_CONNECTIONS_PAGE_SIZE),
  };
}

export function mockDeleteConnection(wordId: string, connectionId: string): ConnectionDeleted | undefined {
  const lemma = lemmaOfWord(wordId);
  const key = [...placeIds].find(([, id]) => id === connectionId)?.[0];
  if (!lemma || !key || !mockSavedPlaces(lemma).includes(key)) return undefined;
  unsaveMockPlace(lemma, key);
  return { word_id: wordId, connections: mockSavedPlaces(lemma).length };
}
