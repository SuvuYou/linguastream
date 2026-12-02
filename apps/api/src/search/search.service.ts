import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  SEARCH_FORMS_MAX,
  SEARCH_PAGE_SIZE,
  type SearchClip,
  type SearchMatch,
  type SearchPage,
  type SearchScope,
  type SearchWord,
} from "@linguastream/contracts";
import { DictionaryRepository, glossKey } from "../dictionary/dictionary.repository";
import { glossKeyOf, pickEntry, shortGloss } from "../dictionary/word-pack";
import type { StoredWord } from "../processing/analyse/analyse";
import { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import { clipWords, exactMarks, headlineMarks, wordMarks } from "./marks";
import { SearchRepository } from "./search.repository";
import type { LemmaFormRow } from "./search.sql";

const KINDS: SearchMatch[] = ["word", "phrase", "words", "translation"];

const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

const capitalised = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function mainLemma(rows: readonly LemmaFormRow[]): { lemma: string; forms: string[] } | null {
  const uses = new Map<string, number>();
  for (const row of rows) uses.set(row.lemma, (uses.get(row.lemma) ?? 0) + row.uses);
  const lemma = [...uses].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))[0]?.[0];
  if (!lemma) return null;
  const forms = new Map<string, { uses: number; spellings: Map<string, number> }>();
  for (const row of rows.filter((r) => r.lemma === lemma)) {
    const text = row.text.replace(EDGE_PUNCTUATION, "");
    if (!text) continue;
    const form = forms.get(text.toLowerCase()) ?? { uses: 0, spellings: new Map<string, number>() };
    form.uses += row.uses;
    form.spellings.set(text, (form.spellings.get(text) ?? 0) + row.uses);
    forms.set(text.toLowerCase(), form);
  }
  return {
    lemma,
    forms: [...forms.values()]
      .map((f) => ({ uses: f.uses, text: [...f.spellings].sort(([a, x], [b, y]) => y - x || a.localeCompare(b))[0]![0] }))
      .sort((a, b) => b.uses - a.uses || a.text.localeCompare(b.text))
      .slice(0, SEARCH_FORMS_MAX)
      .map((f) => f.text),
  };
}

@Injectable()
export class SearchService {
  private readonly logger = new Logger("Search");

  constructor(
    @Inject(SearchRepository) private readonly repository: SearchRepository,
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository,
  ) {}

  async search(userId: string, query: string, page: number, exact = false, scope: SearchScope = "original"): Promise<SearchPage> {
    const started = performance.now();
    const languages = await this.repository.languages(userId);
    const lemmas =
      /\s/.test(query) || scope === "translation" ? null : await this.lemmasOf(languages?.learningLanguage ?? null, query);
    const [rows, word] = await Promise.all([
      this.repository.search({
        userId,
        query,
        lemmas: lemmas && [...lemmas],
        exact,
        scope,
        limit: SEARCH_PAGE_SIZE,
        offset: page * SEARCH_PAGE_SIZE,
      }),
      lemmas && languages && page === 0 ? this.word(userId, languages, [...lemmas]) : null,
    ]);
    const saved = await this.repository.savedLemmas(userId, rows.map((row) => row.lineId));
    this.logger.debug(`Search took ${Math.round(performance.now() - started)} ms, ${rows[0]?.total ?? 0} hits`);
    return {
      query,
      word,
      items: rows.map((row): SearchClip => {
        const match = KINDS[row.kind]!;
        const stored = (row.words as StoredWord[] | null) ?? [];
        const marks = exact
          ? exactMarks(match === "translation" ? (row.translation ?? "") : row.text, query)
          : match === "word"
            ? wordMarks(row.text, stored, lemmas ?? new Set())
            : headlineMarks((match === "translation" ? row.translationHeadline : row.headline) ?? "");
        const words = clipWords(row.text, stored, match === "translation" ? [] : marks, saved.get(row.lineId) ?? new Set());
        return {
          video_id: row.videoId,
          youtube_video_id: row.youtubeVideoId,
          video_title: row.videoTitle,
          line_index: row.lineIndex,
          start_ms: row.startMs,
          end_ms: row.endMs,
          text: row.text,
          translation: row.translation,
          match,
          marks,
          words: [...words.filter((w) => w.matched), ...words.filter((w) => !w.matched)],
          word_i: match === "word" ? (words.find((w) => w.matched)?.i ?? null) : null,
        };
      }),
      page,
      page_size: SEARCH_PAGE_SIZE,
      total: rows[0]?.total ?? 0,
    };
  }

  private async lemmasOf(language: string | null, word: string): Promise<Set<string>> {
    const forms = language ? await this.repository.lemmasOfForm(language, word) : [];
    return new Set([word, word.toLowerCase(), capitalised(word), ...forms]);
  }

  private async word(
    userId: string,
    { learningLanguage: language, nativeLanguage: native }: { learningLanguage: string; nativeLanguage: string },
    lemmas: string[],
  ): Promise<SearchWord | null> {
    const main = mainLemma(await this.repository.lemmaForms(userId, lemmas));
    if (!main) return null;
    const [entries, status] = await Promise.all([
      this.dictionary.entries(language, [main.lemma]),
      this.vocabulary.status(userId, language, main.lemma),
    ]);
    const entry = pickEntry(main.lemma, entries.get(main.lemma.toLowerCase()) ?? []);
    let gloss: string | null = null;
    let glossLanguage: string | null = null;
    if (entry?.firstGloss) {
      const key = glossKeyOf(entry);
      const translated = native === "en" ? undefined : (await this.dictionary.glossTranslations(language, native, [key])).get(glossKey(key));
      gloss = translated ?? shortGloss(entry.firstGloss);
      glossLanguage = translated ? native : "en";
    } else {
      const ai = (await this.dictionary.aiWords(language, native, [main.lemma])).get(main.lemma);
      if (ai?.gloss) {
        gloss = ai.gloss;
        glossLanguage = native;
      }
    }
    return { lemma: main.lemma, pos: entry?.pos ?? null, gloss, gloss_language: glossLanguage, status, forms: main.forms };
  }
}
