import { Inject, Injectable } from "@nestjs/common";
import type { SavedWord } from "@linguastream/contracts";
import { vocabularyLemma } from "../processing/index/lemma-counts";
import { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import type { LookupRequest } from "./word-lookup.service";
import { WordLookupRepository } from "./word-lookup.repository";
import { SenseService } from "./sense.service";

export function grammarOf(morph: string | null | undefined): Record<string, string> {
  if (!morph) return {};
  return Object.fromEntries(
    morph
      .split("|")
      .map((pair) => pair.split("="))
      .filter((pair): pair is [string, string] => pair.length === 2 && !!pair[0] && !!pair[1]),
  );
}

@Injectable()
export class WordSaveService {
  constructor(
    @Inject(WordLookupRepository) private readonly lookups: WordLookupRepository,
    @Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository,
    @Inject(SenseService) private readonly senses: Pick<SenseService, "pickFor">,
  ) {}

  async save({ userId, videoId, index, i }: LookupRequest): Promise<SavedWord | null> {
    const line = await this.lookups.line(userId, videoId, index);
    const word = line?.words.find((w) => w.i === i);
    const lemma = word ? vocabularyLemma(word) : null;
    if (!line || !word || !lemma) return null;
    const meaning = await this.senses.pickFor(userId, line.language, lemma, line.text);
    return this.vocabulary.save(userId, {
      language: line.language,
      lemma,
      connection: {
        videoId,
        lineId: line.lineId,
        youtubeVideoId: line.youtubeVideoId,
        videoTitle: line.videoTitle,
        startMs: line.startMs,
        endMs: line.endMs,
        sentence: line.text,
        translation: line.translation,
        pos: word.pos ?? null,
        grammar: grammarOf(word.morph),
        meaning,
      },
    });
  }
}
