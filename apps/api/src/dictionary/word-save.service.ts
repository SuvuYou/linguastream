import { Inject, Injectable } from "@nestjs/common";
import type { SavedWord } from "@linguastream/contracts";
import { vocabularyLemma } from "../processing/index/lemma-counts";
import { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import type { StoredWord } from "../processing/analyse/analyse";
import type { LookupRequest } from "./word-lookup.service";
import { WordLookupRepository, type NearbyLine } from "./word-lookup.repository";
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

export function splitPartner(word: StoredWord, nearby: readonly NearbyLine[]): NearbyLine | null {
  const verb = word.particle_of;
  return (
    nearby.find((line) =>
      line.words.some((w) => (verb !== undefined ? w.i === verb : w.particle_of === word.i)),
    ) ?? null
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
    const partner = splitPartner(word, line.nearbyLines);
    const [first, second] = !partner ? [line, null] : partner.index < index ? [partner, line] : [line, partner];
    const sentence = second ? `${first.text} ${second.text}` : line.text;
    const meaning = await this.senses.pickFor(userId, line.language, lemma, sentence);
    return this.vocabulary.save(userId, {
      language: line.language,
      lemma,
      connection: {
        videoId,
        lineId: first.lineId,
        nextLineId: second?.lineId ?? null,
        youtubeVideoId: line.youtubeVideoId,
        videoTitle: line.videoTitle,
        startMs: first.startMs,
        endMs: (second ?? first).endMs,
        sentence,
        translation: !second
          ? line.translation
          : first.translation && second.translation
            ? `${first.translation} ${second.translation}`
            : null,
        pos: word.pos ?? null,
        grammar: grammarOf(word.morph),
        meaning,
      },
    });
  }
}
