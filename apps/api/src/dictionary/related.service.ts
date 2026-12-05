import { Inject, Injectable, Logger } from "@nestjs/common";
import { RELATION_GROUPS, type EntryRelations, type RelatedTerm, type RelationGroup } from "@linguastream/contracts";
import { describeError } from "../processing/processing-error";
import { UsageService } from "../usage/usage.service";
import { UsersRepository } from "../users/users.repository";
import { DictionaryRepository, glossKey, type StoredTerm } from "./dictionary.repository";
import { WORD_AI, type WordAi } from "./word-ai";
import { GLOSS_BATCH, MISSING_BATCH } from "./word-pack.service";
import { glossKeyOf, pickEntry, shortGloss, type EntrySummary } from "./word-pack";

const GROUPS = Object.keys(RELATION_GROUPS) as RelationGroup[];
const BY_RANK: ReadonlySet<RelationGroup> = new Set(["synonyms", "related"]);

@Injectable()
export class RelatedService {
  private readonly logger = new Logger(RelatedService.name);

  constructor(
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(UsersRepository) private readonly users: Pick<UsersRepository, "findProfile">,
    @Inject(UsageService) private readonly usage: Pick<UsageService, "startAiCall">,
    @Inject(WORD_AI) private readonly ai: Pick<WordAi, "translateGlosses" | "describeMissing">,
  ) {}

  async related(userId: string, language: string, lemma: string): Promise<EntryRelations[]> {
    const [stored, thesaurus, profile] = await Promise.all([
      this.dictionary.relations(language, lemma),
      this.dictionary.thesaurusSynonyms(language, lemma),
      this.users.findProfile(userId),
    ]);
    if (stored.length === 0) return [];
    const nativeLanguage = profile?.nativeLanguage ?? "en";

    const merged = stored.map((entry, i) => ({
      ...entry,
      synonyms: i === 0 ? withoutRepeats([...entry.synonyms, ...thesaurus], lemma) : entry.synonyms,
    }));
    const allWords = [...new Set(merged.flatMap((entry) => GROUPS.flatMap((g) => entry[g].map((t) => t.word))))];
    const ranks = await this.dictionary.ranks(language, allWords);
    const capped = merged.map((entry) => {
      const groups = Object.fromEntries(
        GROUPS.map((group) => {
          const terms = BY_RANK.has(group) ? byRank(entry[group], ranks) : entry[group];
          return [group, terms.slice(0, RELATION_GROUPS[group].max)];
        }),
      ) as Record<RelationGroup, StoredTerm[]>;
      return { word: entry.word, pos: entry.pos, groups };
    });

    const words = [...new Set(capped.flatMap((entry) => GROUPS.flatMap((g) => entry.groups[g].map((t) => t.word))))];
    const byLower = await this.dictionary.entries(language, words);
    const entryOf = new Map<string, EntrySummary | null>(
      words.map((word) => {
        const found = pickEntry(word, byLower.get(word.toLowerCase()) ?? []);
        return [word, found?.firstGloss ? found : null];
      }),
    );
    const withEntry = [...new Map([...entryOf.values()].flatMap((e) => (e ? [[glossKey(glossKeyOf(e)), e] as const] : []))).values()];
    const missing = words.filter((word) => !entryOf.get(word));

    const [translations, aiWords] = await Promise.all([
      nativeLanguage === "en"
        ? new Map<string, string>()
        : this.dictionary.glossTranslations(language, nativeLanguage, withEntry.map(glossKeyOf)),
      this.dictionary.aiWords(language, nativeLanguage, missing),
    ]);

    const toTranslate = nativeLanguage === "en" ? [] : withEntry.filter((e) => !translations.has(glossKey(glossKeyOf(e)))).slice(0, GLOSS_BATCH);
    if (toTranslate.length > 0) {
      const answers = await this.ask(userId, () =>
        this.ai.translateGlosses(
          toTranslate.map((e) => ({ word: e.word, pos: e.pos, gloss: glossKeyOf(e).gloss, example: e.firstExample })),
          language,
          nativeLanguage,
        ),
      );
      const items = toTranslate.flatMap((e, i) => {
        const text = answers?.get(i);
        return text ? [{ ...glossKeyOf(e), text }] : [];
      });
      if (items.length > 0) {
        await this.dictionary.saveGlossTranslations(language, nativeLanguage, items);
        for (const item of items) translations.set(glossKey(item), item.text);
      }
    }

    const toDescribe = missing.filter((word) => !aiWords.has(word)).slice(0, MISSING_BATCH);
    if (toDescribe.length > 0) {
      const answers = await this.ask(userId, () =>
        this.ai.describeMissing(
          toDescribe.map((word) => ({ word, example: null })),
          language,
          nativeLanguage,
        ),
      );
      const described = toDescribe.flatMap((lemma, i) => {
        const answer = answers?.get(i);
        return answer ? [{ lemma, ...answer }] : [];
      });
      if (described.length > 0) {
        await this.dictionary.saveAiWords(language, nativeLanguage, described);
        for (const { lemma: word, ...answer } of described) aiWords.set(word, answer);
      }
    }

    const meaningOf = (term: StoredTerm): RelatedTerm => {
      const entry = entryOf.get(term.word);
      const rank = ranks.get(term.word) ?? null;
      if (entry) {
        const gloss = translations.get(glossKey(glossKeyOf(entry))) ?? shortGloss(entry.firstGloss!);
        return { ...term, gloss, gloss_source: "dictionary", rank };
      }
      const ai = aiWords.get(term.word)?.gloss;
      if (ai) return { ...term, gloss: ai, gloss_source: "ai", rank };
      if (term.note) return { ...term, gloss: term.note, gloss_source: "dictionary", rank };
      return { ...term, gloss: null, gloss_source: null, rank };
    };

    return capped.map(({ word, pos, groups }) => ({
      word,
      pos,
      phrases: groups.phrases.map(meaningOf),
      synonyms: groups.synonyms.map(meaningOf),
      antonyms: groups.antonyms.map(meaningOf),
      related: groups.related.map(meaningOf),
    }));
  }

  private async ask<T>(userId: string, call: () => Promise<T>): Promise<T | null> {
    try {
      await this.usage.startAiCall(userId, "ai_related");
      return await call();
    } catch (err) {
      this.logger.warn(`Related word meanings: AI call skipped: ${describeError(err)}`);
      return null;
    }
  }
}

function withoutRepeats(terms: StoredTerm[], lemma: string): StoredTerm[] {
  const seen = new Set([lemma.toLowerCase()]);
  return terms.filter((term) => {
    const key = term.word.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function byRank(terms: StoredTerm[], ranks: Map<string, number>): StoredTerm[] {
  return terms
    .map((term, i) => ({ term, i, rank: ranks.get(term.word) ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map(({ term }) => term);
}
