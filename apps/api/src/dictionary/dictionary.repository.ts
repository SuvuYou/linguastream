import { Injectable } from "@nestjs/common";
import type {
  DictionaryEntry,
  DictionarySense,
  EntryEtymology,
  WordForm,
} from "@linguastream/contracts";
import { db } from "@linguastream/db";
import { shortGloss, type AiWord, type EntrySummary } from "./word-pack";
import type { NounForm } from "../processing/analyse/analyse";

export const DICTIONARY_LANGUAGE = "de";

const VERB_POS = ["verb"];

const FORMS_LIMIT = 300;

type RelationKind = "phrases" | "related" | "synonyms" | "antonyms";

interface Sense {
  gloss?: string;
  glosses?: string[];
  tags?: string[];
  example?: string | null;
  example_en?: string | null;
}

const fullSense = (sense: Sense): DictionarySense => ({
  gloss: sense.gloss ?? "",
  glosses: sense.glosses ?? (sense.gloss ? [sense.gloss] : []),
  tags: sense.tags ?? [],
  example: sense.example ?? null,
  example_en: sense.example_en ?? null,
});

export interface GlossKey {
  word: string;
  pos: string;
  gloss: string;
}

@Injectable()
export class DictionaryRepository {
  private imported = new Set<string>();

  async isImported(language: string): Promise<boolean> {
    if (this.imported.has(language)) return true;
    const found = await db.dictionaryEntry.findFirst({
      where: { language },
      select: { id: true },
    });
    if (found) this.imported.add(language);
    return !!found;
  }

  async canBeVerb(language: string, form: string): Promise<boolean> {
    const found = await db.dictionaryForm.findFirst({
      where: { language, formLower: form.toLowerCase(), pos: { in: VERB_POS } },
      select: { id: true },
    });
    return !!found;
  }

  async entries(
    language: string,
    lemmas: string[],
  ): Promise<Map<string, EntrySummary[]>> {
    const lower = [...new Set(lemmas.map((l) => l.toLowerCase()))];
    const rows = await db.dictionaryEntry.findMany({
      where: { language, wordLower: { in: lower } },
      select: {
        word: true,
        wordLower: true,
        pos: true,
        gender: true,
        plural: true,
        flags: true,
        senses: true,
        senseCount: true,
      },
    });
    const byLower = new Map<string, EntrySummary[]>();
    for (const row of rows) {
      const first = (row.senses as Sense[] | null)?.[0];
      const summary: EntrySummary = {
        word: row.word,
        pos: row.pos,
        gender: row.gender,
        plural: row.plural,
        flags: row.flags,
        senseCount: row.senseCount,
        firstGloss: first?.gloss ?? null,
        firstExample: first?.example ?? null,
      };
      byLower.set(row.wordLower, [
        ...(byLower.get(row.wordLower) ?? []),
        summary,
      ]);
    }
    return byLower;
  }

  async fullEntries(
    language: string,
    lemma: string,
  ): Promise<DictionaryEntry[]> {
    const rows = await db.dictionaryEntry.findMany({
      where: { language, wordLower: lemma.toLowerCase() },
      orderBy: [{ senseCount: "desc" }, { id: "asc" }],
      select: {
        word: true,
        pos: true,
        gender: true,
        plural: true,
        flags: true,
        senses: true,
        ipa: true,
        syllables: true,
      },
    });
    return rows.map((row) => ({
      ...row,
      senses: ((row.senses as Sense[] | null) ?? []).map(fullSense),
    }));
  }

  async relations(language: string, lemma: string): Promise<StoredRelations[]> {
    const rows = await db.dictionaryEntry.findMany({
      where: { language, wordLower: lemma.toLowerCase() },
      orderBy: [{ senseCount: "desc" }, { id: "asc" }],
      select: { word: true, pos: true, relations: true },
    });
    return rows.map((row) => {
      const stored = (row.relations ?? {}) as Partial<Record<RelationKind, StoredTerm[]>>;
      return {
        word: row.word,
        pos: row.pos,
        phrases: stored.phrases ?? [],
        related: stored.related ?? [],
        synonyms: stored.synonyms ?? [],
        antonyms: stored.antonyms ?? [],
      };
    });
  }

  async thesaurusSynonyms(language: string, lemma: string): Promise<StoredTerm[]> {
    const own = await db.thesaurusTerm.findMany({
      where: { language, wordLower: lemma.toLowerCase() },
      select: { synset: true },
    });
    if (own.length === 0) return [];
    const rows = await db.thesaurusTerm.findMany({
      where: { language, synset: { in: [...new Set(own.map((r) => r.synset))] }, wordLower: { not: lemma.toLowerCase() } },
      orderBy: [{ synset: "asc" }, { id: "asc" }],
      select: { word: true, tags: true },
    });
    return rows.map((row) => ({ word: row.word, tags: row.tags, note: null }));
  }

  async etymology(language: string, lemma: string, nativeLanguage: string): Promise<EntryEtymology[]> {
    const rows = await db.dictionaryEntry.findMany({
      where: { language, wordLower: lemma.toLowerCase() },
      orderBy: [{ senseCount: "desc" }, { id: "asc" }],
      select: { word: true, pos: true, senses: true, construction: true },
    });
    const seen = new Set<string>();
    const built = rows.flatMap((row) => {
      const construction = row.construction as StoredConstruction | null;
      if (!construction?.parts?.length) return [];
      const key = construction.parts.map((part) => part.word).join("|");
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ row, construction }];
    });
    if (built.length === 0) return [];

    const words = [...new Set(built.flatMap(({ construction }) => construction.parts.flatMap((p) => [p.word, bare(p.word)])))];
    const candidates = await db.dictionaryEntry.findMany({
      where: { language, wordLower: { in: words.map((w) => w.toLowerCase()) } },
      select: { word: true, pos: true, senses: true, senseCount: true },
    });
    const match = (word: string) => {
      const tries = [
        (c: (typeof candidates)[number]) => c.word === word,
        (c: (typeof candidates)[number]) => c.word === bare(word),
        (c: (typeof candidates)[number]) => c.word.toLowerCase() === bare(word).toLowerCase(),
      ];
      for (const test of tries) {
        const found = candidates.filter(test).sort((a, b) => b.senseCount - a.senseCount)[0];
        if (found) return found;
      }
      return null;
    };
    const keyOf = (entry: { word: string; pos: string; senses: unknown }): GlossKey => {
      const first = firstGlossOf(entry.senses);
      return { word: entry.word, pos: entry.pos, gloss: first ? shortGloss(first) : "" };
    };

    const resolved = built.map(({ row, construction }) => ({
      row,
      construction,
      parts: construction.parts.map((part) => ({ part, entry: part.kind === "interfix" ? null : match(part.word) })),
    }));
    const keys = resolved.flatMap(({ row, parts }) => [keyOf(row), ...parts.flatMap(({ entry }) => (entry ? [keyOf(entry)] : []))]);
    const cached = nativeLanguage === "en" ? new Map<string, string>() : await this.glossTranslations(language, nativeLanguage, keys);
    const meaning = (entry: { word: string; pos: string; senses: unknown } | null, fallback: string | null) => {
      if (!entry) return fallback;
      const key = keyOf(entry);
      return cached.get(glossKey(key)) ?? fallback ?? (key.gloss || null);
    };

    return resolved.map(({ row, construction, parts }) => ({
      word: row.word,
      pos: row.pos,
      gloss: meaning(row, null),
      source: construction.source,
      parts: parts.map(({ part, entry }) => ({
        word: part.word,
        kind: part.kind,
        pos: entry?.pos ?? null,
        gloss: meaning(entry, part.gloss),
      })),
    }));
  }

  async forms(language: string, lemma: string): Promise<WordForm[]> {
    const rows = await db.dictionaryForm.findMany({
      where: { language, lemma },
      orderBy: { id: "asc" },
      select: { form: true, pos: true, tags: true },
      take: FORMS_LIMIT,
    });
    const seen = new Set<string>();
    return rows.filter((row) => {
      const key = `${row.pos}|${row.form}|${row.tags.join(",")}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async nounForms(
    language: string,
    forms: string[],
  ): Promise<Map<string, NounForm>> {
    if (forms.length === 0) return new Map();
    const formRows = await db.dictionaryForm.findMany({
      where: { language, pos: "noun", form: { in: forms } },
      select: { form: true, lemma: true },
    });
    const entries = new Set(
      (
        await db.dictionaryEntry.findMany({
          where: {
            language,
            pos: "noun",
            word: {
              in: [...new Set([...forms, ...formRows.map((row) => row.lemma)])],
            },
          },
          select: { word: true },
          distinct: ["word"],
        })
      ).map((row) => row.word),
    );
    const out = new Map<string, NounForm>();
    const of = (form: string) =>
      out.get(form) ??
      out.set(form, { entry: entries.has(form), lemmas: [] }).get(form)!;
    for (const form of forms) if (entries.has(form)) of(form);
    for (const row of formRows) {
      if (row.lemma === row.form || !entries.has(row.lemma)) continue;
      const found = of(row.form);
      if (!found.lemmas.includes(row.lemma)) found.lemmas.push(row.lemma);
    }
    return out;
  }
  async entryWords(language: string, words: string[]): Promise<Set<string>> {
    if (words.length === 0) return new Set();
    const rows = await db.dictionaryEntry.findMany({
      where: { language, word: { in: [...new Set(words)] } },
      select: { word: true },
      distinct: ["word"],
    });
    return new Set(rows.map((row) => row.word));
  }

  async headwords(
    language: string,
    pos: string[],
    words: string[],
  ): Promise<Set<string>> {
    if (words.length === 0) return new Set();
    const rows = await db.dictionaryEntry.findMany({
      where: {
        language,
        pos: { in: pos },
        wordLower: { in: [...new Set(words.map((w) => w.toLowerCase()))] },
      },
      select: { wordLower: true },
      distinct: ["wordLower"],
    });
    return new Set(rows.map((row) => row.wordLower));
  }

  async formLemmas(
    language: string,
    pos: string[],
    forms: string[],
  ): Promise<Map<string, string>> {
    if (forms.length === 0) return new Map();
    const rows = await db.dictionaryForm.findMany({
      where: {
        language,
        pos: { in: pos },
        formLower: { in: [...new Set(forms.map((f) => f.toLowerCase()))] },
      },
      select: { formLower: true, lemma: true },
    });
    const entries = await this.headwords(
      language,
      pos,
      rows.map((row) => row.lemma),
    );
    const byForm = new Map<string, Set<string>>();
    for (const row of rows) {
      if (!entries.has(row.lemma.toLowerCase())) continue;
      byForm.set(
        row.formLower,
        (byForm.get(row.formLower) ?? new Set()).add(row.lemma),
      );
    }
    return new Map(
      [...byForm]
        .filter(([, lemmas]) => lemmas.size === 1)
        .map(([form, lemmas]) => [form, [...lemmas][0]!]),
    );
  }

  async ranks(
    language: string,
    lemmas: string[],
  ): Promise<Map<string, number>> {
    const rows = await db.lemmaFrequency.findMany({
      where: { language, word: { in: lemmas } },
      select: { word: true, rank: true },
    });
    return new Map(rows.map((r) => [r.word, r.rank]));
  }

  async glossTranslations(
    language: string,
    target: string,
    keys: GlossKey[],
  ): Promise<Map<string, string>> {
    if (keys.length === 0) return new Map();
    const rows = await db.glossTranslation.findMany({
      where: {
        language,
        targetLanguage: target,
        word: { in: [...new Set(keys.map((k) => k.word))] },
      },
      select: { word: true, pos: true, gloss: true, text: true },
    });
    return new Map(rows.map((r) => [glossKey(r), r.text]));
  }

  async saveGlossTranslations(
    language: string,
    target: string,
    items: (GlossKey & { text: string })[],
  ) {
    if (items.length === 0) return;
    await db.glossTranslation.createMany({
      data: items.map((item) => ({
        language,
        targetLanguage: target,
        ...item,
      })),
      skipDuplicates: true,
    });
  }

  async usageNote(language: string, target: string, key: GlossKey): Promise<{ note: string | null } | null> {
    const row = await db.usageNote.findUnique({
      where: { language_word_pos_gloss_targetLanguage: { language, targetLanguage: target, ...key } },
      select: { note: true },
    });
    return row;
  }

  async saveUsageNote(language: string, target: string, key: GlossKey, note: string | null) {
    await db.usageNote.createMany({
      data: [{ language, targetLanguage: target, ...key, note }],
      skipDuplicates: true,
    });
  }

  async aiWords(
    language: string,
    target: string,
    lemmas: string[],
  ): Promise<Map<string, AiWord>> {
    const rows = await db.aiWordEntry.findMany({
      where: { language, targetLanguage: target, lemma: { in: lemmas } },
      select: {
        lemma: true,
        pos: true,
        gender: true,
        gloss: true,
        parts: true,
      },
    });
    return new Map(rows.map(({ lemma, ...word }) => [lemma, word]));
  }

  async saveAiWords(
    language: string,
    target: string,
    words: (AiWord & { lemma: string })[],
  ) {
    if (words.length === 0) return;
    await db.aiWordEntry.createMany({
      data: words.map((word) => ({
        language,
        targetLanguage: target,
        ...word,
      })),
      skipDuplicates: true,
    });
  }
}

export interface StoredTerm {
  word: string;
  tags: string[];
  note: string | null;
}

export interface StoredRelations {
  word: string;
  pos: string;
  phrases: StoredTerm[];
  related: StoredTerm[];
  synonyms: StoredTerm[];
  antonyms: StoredTerm[];
}

interface StoredConstruction {
  source: "wiktionary" | "split";
  parts: { word: string; kind: "prefix" | "suffix" | "interfix" | "word"; gloss: string | null }[];
}

const bare = (word: string) => word.replace(/^-+|-+$/g, "");

function firstGlossOf(senses: unknown): string | null {
  const first = Array.isArray(senses) ? (senses[0] as { gloss?: string } | undefined) : undefined;
  return first?.gloss || null;
}

export function glossKey(key: GlossKey): string {
  return JSON.stringify([key.word, key.pos, key.gloss]);
}
