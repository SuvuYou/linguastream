import { Inject, Injectable } from "@nestjs/common";
import type { DictionaryEntry, WordLookup, WordPhrase, WordUses } from "@linguastream/contracts";
import { matchPhrase } from "@linguastream/db";
import { isCountedWord, vocabularyLemma } from "../processing/index/lemma-counts";
import { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import { DictionaryRepository, glossKey } from "./dictionary.repository";
import { glossKeyOf, packWord, pickEntry, shortGloss, type EntrySummary } from "./word-pack";
import { PhrasesRepository } from "./phrases.repository";
import { WordLookupRepository, type LookupLine } from "./word-lookup.repository";
import { separableSplit } from "./separable";

export interface LookupRequest {
  userId: string;
  videoId: string;
  index: number;
  i: number;
}

const summaryOf = (entry: DictionaryEntry): EntrySummary => ({
  word: entry.word,
  pos: entry.pos,
  gender: entry.gender,
  plural: entry.plural,
  flags: entry.flags,
  senseCount: entry.senses.length,
  firstGloss: entry.senses[0]?.gloss || null,
  firstExample: entry.senses[0]?.example ?? null,
});

@Injectable()
export class WordLookupService {
  constructor(
    @Inject(WordLookupRepository) private readonly lookups: WordLookupRepository,
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository,
    @Inject(PhrasesRepository) private readonly phrases: PhrasesRepository,
  ) {}

  private async phraseOf(line: LookupLine, index: number, i: number): Promise<WordPhrase | null> {
    if (process.env.PHRASES_IN_LOOKUP !== "true") return null;
    const lines = [{ index, words: line.words }, ...line.nearbyLines];
    const found = matchPhrase(await this.phrases.index(line.language), { line_index: index, i }, lines);
    if (!found) return null;
    const gloss = found.gloss ? shortGloss(found.gloss) : null;
    const key = { word: found.text, pos: "verb", gloss: gloss ?? "" };
    const translated =
      gloss && line.nativeLanguage !== "en"
        ? (await this.dictionary.glossTranslations(line.language, line.nativeLanguage, [key])).get(glossKey(key))
        : undefined;
    return {
      text: found.text,
      gloss: translated ?? gloss,
      gloss_language: translated ? line.nativeLanguage : gloss ? "en" : null,
      words: found.words,
    };
  }

  async uses(userId: string, videoId: string, lemma: string): Promise<WordUses | null> {
    const lines = await this.lookups.linesWithLemma(userId, videoId, lemma);
    if (!lines) return null;
    return {
      lemma,
      uses: lines.flatMap((line) =>
        line.words
          .filter((word) => isCountedWord(word) && word.lemma === lemma)
          .map((word) => ({
            line_index: line.index,
            i: word.i,
            start_ms: line.startMs,
            text: line.text,
            marks: line.words.filter((w) => w.i === word.i || w.particle_of === word.i).map((w) => w.text),
          })),
      ),
    };
  }

  async lookup({ userId, videoId, index, i }: LookupRequest): Promise<WordLookup | null> {
    const line = await this.lookups.line(userId, videoId, index);
    const word = line?.words.find((w) => w.i === i);
    if (!line || !word) return null;
    const { language, nativeLanguage } = line;
    const lemma = vocabularyLemma(word);
    const separable = separableSplit(word, line.words, line.nearbyWords);
    const described = separable && word.particle_of !== undefined ? separable.verb : word;
    const base = {
      video_id: videoId,
      line_index: index,
      line: { text: line.text, translation: line.translation },
      word: { i, text: word.text, pos: described.pos ?? null, morph: described.morph ?? null },
      language,
      native_language: nativeLanguage,
    };
    if (!lemma) {
      return {
        ...base,
        lemma: null,
        status: "unknown",
        rank: null,
        gloss: null,
        gloss_language: null,
        entries: [],
        forms: [],
        split: null,
        phrase: null,
        ai: null,
        connections: 0,
        saved_here: false,
        personal: null,
      };
    }

    const [found, forms, status, ranks, saved, phrase] = await Promise.all([
      this.dictionary.fullEntries(language, lemma),
      this.dictionary.forms(language, lemma),
      this.vocabulary.status(userId, language, lemma),
      this.dictionary.ranks(language, [lemma]),
      this.vocabulary.savedInfo(userId, language, lemma, line.lineId),
      this.phraseOf(line, index, i),
    ]);
    const entries = [...found.filter((e) => e.word === lemma), ...found.filter((e) => e.word !== lemma)];
    const entry = pickEntry(lemma, entries.map(summaryOf));
    const [translations, aiWords] = await Promise.all([
      entry && nativeLanguage !== "en"
        ? this.dictionary.glossTranslations(language, nativeLanguage, [glossKeyOf(entry)])
        : new Map<string, string>(),
      entry ? new Map() : this.dictionary.aiWords(language, nativeLanguage, [lemma]),
    ]);
    const ai = aiWords.get(lemma) ?? null;
    const packed = packWord(
      {
        lemma,
        count: 1,
        entry,
        translation: entry ? (translations.get(glossKey(glossKeyOf(entry))) ?? null) : null,
        ai,
        rank: ranks.get(lemma) ?? null,
        status,
      },
      nativeLanguage,
    );
    return {
      ...base,
      lemma,
      status,
      rank: packed.rank,
      gloss: packed.gloss,
      gloss_language: packed.gloss_language,
      entries,
      forms,
      split: separable?.split ?? null,
      phrase,
      ai,
      connections: saved.connections,
      saved_here: saved.savedHere,
      personal: saved.personal,
    };
  }
}
