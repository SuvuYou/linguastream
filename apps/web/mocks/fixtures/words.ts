import type {
  AiWordEntry,
  DictionaryEntry,
  EntryEtymology,
  EntryRelations,
  RelatedTerm,
  SavedVideoWords,
  WordEtymology,
  WordForm,
  WordRelations,
  WordSplit,
  Line,
  PackWord,
  PersonalMeaning,
  SavedWord,
  SetWordSense,
  WordSense,
  WordLookup,
  WordPack,
  WordStatus,
  WordUses,
  WordUsage,
  SenseRef,
} from "@linguastream/contracts";
import { usageLabels } from "@linguastream/contracts";

const FORMS: Record<string, string | null> = {
  Guten: "gut",
  zeige: "zeigen",
  euch: "ihr",
  frühstücken: "frühstücken",
  frühstückt: "frühstücken",
  fangen: "anfangen",
  an: "anfangen",
  am: "an",
  ist: "sein",
  war: "sein",
  gibt: "geben",
  solltet: "sollen",
  laufen: "laufen",
  zum: "zu",
  öffnet: "öffnen",
  kommen: "kommen",
  Leute: "Leute",
  nehme: "nehmen",
  rufen: "rufen",
  habt: "haben",
  bekommt: "bekommen",
  brauche: "brauchen",
  röstet: "rösten",
  Probiert: "probieren",
  probieren: "probieren",
  fahren: "fahren",
  sieht: "sehen",
  Schreibt: "schreiben",
  Hamburg: null,
  Elbe: null,
  Matjes: "Matjes",
};

export function lemmaOf(core: string): string | null {
  if (core in FORMS) return FORMS[core]!;
  if (!/\p{L}/u.test(core)) return null;
  return core;
}

const sense = (gloss: string, example: string | null = null, example_en: string | null = null, tags: string[] = []) => ({
  gloss,
  glosses: [gloss],
  tags,
  example,
  example_en,
});

interface MockWord {
  entries: DictionaryEntry[];
  rank: number | null;
  gloss: string | null;
}

const entry = (
  word: string,
  pos: string,
  senses: ReturnType<typeof sense>[],
  extra: Partial<Pick<DictionaryEntry, "gender" | "plural" | "flags" | "ipa" | "syllables">> = {},
): DictionaryEntry => ({ word, pos, gender: null, plural: null, flags: [], senses, ipa: [], syllables: [], ...extra });

const DICTIONARY: Record<string, MockWord> = {
  unbedingt: {
    rank: 1240,
    gloss: "absolutely, definitely",
    entries: [
      entry("unbedingt", "adverb", [
        sense("absolutely, definitely", "Das musst du unbedingt sehen.", "You absolutely have to see that."),
        sense("unconditionally"),
      ]),
    ],
  },
  Hafen: {
    rank: 2810,
    gloss: "harbour, port",
    entries: [entry("Hafen", "noun", [sense("harbour, port", "Das Schiff liegt im Hafen.", "The ship is in the harbour."), sense("haven, refuge")], { gender: "m", plural: "Häfen", ipa: ["/ˈhaːfn̩/"], syllables: ["Ha", "fen"] })],
  },
  anfangen: {
    rank: 610,
    gloss: "to begin, to start",
    entries: [entry("anfangen", "verb", [sense("to begin, to start", "Der Film fängt um acht an.", "The film starts at eight."), sense("to do (with)")], { flags: ["separable"], ipa: ["/ˈanˌfaŋən/", "[ˈanˌfaŋən]"], syllables: ["an", "fan", "gen"] })],
  },
  frühstücken: {
    rank: 9800,
    gloss: "to have breakfast",
    entries: [entry("frühstücken", "verb", [sense("to have breakfast")])],
  },
  ruhig: {
    rank: 1460,
    gloss: "quiet, calm",
    entries: [entry("ruhig", "adjective", [sense("quiet, calm"), sense("feel free to (as a particle)", "Komm ruhig rein.", "Feel free to come in.", ["colloquial"])])],
  },
  morgens: {
    rank: 3900,
    gloss: "in the morning",
    entries: [entry("morgens", "adverb", [sense("in the morning, in the mornings")])],
  },
  Morgen: {
    rank: 420,
    gloss: "morning",
    entries: [
      entry("Morgen", "noun", [sense("morning"), sense("acre (old unit of land)")], { gender: "m", plural: "Morgen" }),
      entry("morgen", "adverb", [sense("tomorrow")]),
    ],
  },
  Markt: {
    rank: 2100,
    gloss: "market",
    entries: [entry("Markt", "noun", [sense("market"), sense("marketplace, square")], { gender: "m", plural: "Märkte" })],
  },
  probieren: {
    rank: 3300,
    gloss: "to try, to taste",
    entries: [entry("probieren", "verb", [sense("to try, to taste"), sense("to attempt")])],
  },
  Fähre: {
    rank: 12400,
    gloss: "ferry",
    entries: [entry("Fähre", "noun", [sense("ferry")], { gender: "f", plural: "Fähren" })],
  },
  Kaffee: {
    rank: 1900,
    gloss: "coffee",
    entries: [entry("Kaffee", "noun", [sense("coffee"), sense("afternoon coffee and cake")], { gender: "m" })],
  },
  sein: {
    rank: 3,
    gloss: "to be",
    entries: [
      entry("sein", "verb", [sense("to be"), sense("to exist"), sense("auxiliary for the perfect tense")], { flags: ["aux-sein"] }),
      entry("sein", "determiner", [sense("his, its")]),
    ],
  },
  weil: { rank: 160, gloss: "because", entries: [entry("weil", "conjunction", [sense("because")])] },
  noch: { rank: 45, gloss: "still, yet", entries: [entry("noch", "adverb", [sense("still, yet"), sense("another, more")])] },
};

const form = (text: string, ...tags: string[]): WordForm => ({ form: text, pos: "", tags });

const FORMS_OF: Record<string, WordForm[]> = {
  anfangen: [
    form("fängt an", "present", "singular", "third-person"),
    form("fange an", "first-person", "indicative", "present", "singular"),
    form("fängst an", "indicative", "present", "second-person", "singular"),
    form("fängt an", "indicative", "present", "singular", "third-person"),
    form("fangen an", "first-person", "indicative", "plural", "present"),
    form("fangt an", "indicative", "plural", "present", "second-person"),
    form("fangen an", "indicative", "plural", "present", "third-person"),
    form("fing an", "indicative", "preterite", "singular", "third-person"),
    form("fingen an", "first-person", "indicative", "plural", "preterite"),
    form("fang an", "imperative", "second-person", "singular"),
    form("fangt an", "imperative", "plural", "second-person"),
    form("anfange", "first-person", "indicative", "present", "singular", "subordinate-clause"),
    form("fange an", "first-person", "singular", "subjunctive", "subjunctive-i"),
    form("anfangen", "infinitive"),
    form("angefangen", "participle", "past"),
    form("hat angefangen", "indicative", "multiword-construction", "perfect", "singular", "third-person"),
    form("ist angefangen", "Northwest-German", "colloquial", "indicative", "multiword-construction", "perfect", "singular", "third-person"),
  ],
  Hafen: [
    form("Hafens", "genitive"),
    form("Hafen", "nominative", "singular"),
    form("Hafens", "genitive", "singular"),
    form("Hafen", "dative", "singular"),
    form("Hafen", "accusative", "singular"),
    form("Häfen", "definite", "nominative", "plural"),
    form("Häfen", "definite", "genitive", "plural"),
    form("Häfen", "dative", "definite", "plural"),
    form("Häfen", "accusative", "definite", "plural"),
    form("Häfchen", "diminutive", "neuter"),
  ],
};

const SPLITS: Record<string, WordSplit> = {
  anfangen: { verb: "fangen", particle: "an", prefix: "an", base: "fangen" },
};

const PHRASES = [{ text: "ruhig sein", gloss: "to be quiet", lemmas: ["ruhig", "sein"] }];

function phraseOf(line: Line, lemma: string): WordLookup["phrase"] {
  const phrase = PHRASES.find((p) => p.lemmas.includes(lemma));
  const words = phrase?.lemmas.map((l) => line.words.find((w) => w.lemma === l));
  if (!phrase || !words || words.some((w) => !w)) return null;
  return {
    text: phrase.text,
    gloss: phrase.gloss,
    gloss_language: "en",
    words: words.map((w) => ({ line_index: line.index, i: w!.i, text: w!.text })).sort((a, b) => a.i - b.i),
  };
}

const MORPH: Record<string, string> = {
  fangen: "Mood=Ind|Number=Plur|Person=1|Tense=Pres|VerbForm=Fin",
  "an,": "Mood=Ind|Number=Plur|Person=1|Tense=Pres|VerbForm=Fin",
  Hafen: "Case=Dat|Gender=Masc|Number=Sing",
  ruhig: "Degree=Pos",
};

const AI_WORDS: Record<string, AiWordEntry> = {
  Zimtschnecke: { pos: "noun", gender: "f", gloss: "cinnamon roll", parts: ["Zimt", "Schnecke"] },
  Fischbrötchen: { pos: "noun", gender: "n", gloss: "fish sandwich", parts: ["Fisch", "Brötchen"] },
};

const INITIAL_STATUSES: Record<string, WordStatus> = {
  unbedingt: "learning",
  anfangen: "learning",
  ruhig: "learning",
  Hafen: "unknown",
  Franzbrötchen: "unknown",
  Zimtschnecke: "unknown",
  Fähre: "unknown",
  Fischbrötchen: "unknown",
  Matjes: "ignored",
};

let statuses = new Map<string, WordStatus>(Object.entries(INITIAL_STATUSES));
let saved = new Map<string, Set<string>>();
let choices = new Map<string, SetWordSense>();
let wordIds = new Map<string, string>();
let personal = new Map<string, PersonalMeaning>();

export function mockWordIdOf(lemma: string): string {
  let id = wordIds.get(lemma);
  if (!id) {
    id = `0190f3c2-7d1a-7c00-8c00-${String(wordIds.size + 1).padStart(12, "0")}`;
    wordIds.set(lemma, id);
  }
  return id;
}

export function mockSavedLemma(wordId: string): string | undefined {
  for (const [lemma, id] of wordIds) if (id === wordId && saved.has(lemma)) return lemma;
  return undefined;
}

export function mockSavedPlaces(lemma: string): string[] {
  return [...(saved.get(lemma) ?? [])];
}

export function unsaveMockPlace(lemma: string, place: string) {
  saved.get(lemma)?.delete(place);
}

export function mockPersonal(lemma: string): PersonalMeaning | null {
  if (!saved.has(lemma)) return null;
  const id = mockWordIdOf(lemma);
  return personal.get(id) ?? { word_id: id, own_translation: null, sense_translations: [], note: null };
}

export function setMockPersonal(meaning: PersonalMeaning) {
  personal.set(meaning.word_id, meaning);
}

const CONTEXT_GLOSS: Record<string, string> = { ruhig: "quiet", Morgen: "morning", Hafen: "harbour", sein: "to be" };

export function mockWordSense(line: Line, i: number): WordSense | undefined {
  const lemma = line.words.find((w) => w.i === i)?.lemma;
  if (!lemma) return undefined;
  const entries = DICTIONARY[lemma]?.entries ?? [];
  const total = entries.reduce((sum, e) => sum + e.senses.length, 0);
  if (total === 0) return { pick: null, reason: "no_entry" };
  const first = entries[0]!;
  if (total === 1)
    return { pick: { entry_word: first.word, entry_pos: first.pos, sense_index: 0, gloss: null, source: "single" }, reason: null };
  const chosen = choices.get(`${line.index}:${lemma}`);
  if (chosen) return { pick: { ...chosen, gloss: null, source: "user" }, reason: null };
  return {
    pick: { entry_word: first.word, entry_pos: first.pos, sense_index: 0, gloss: CONTEXT_GLOSS[lemma] ?? null, source: "ai" },
    reason: null,
  };
}

export function mockSetWordSense(line: Line, i: number, choice: SetWordSense): WordSense | undefined {
  const lemma = line.words.find((w) => w.i === i)?.lemma;
  if (!lemma) return undefined;
  choices.set(`${line.index}:${lemma}`, choice);
  return mockWordSense(line, i);
}

export function resetMockWordStatuses() {
  statuses = new Map(Object.entries(INITIAL_STATUSES));
  saved = new Map();
  choices = new Map();
  wordIds = new Map();
  personal = new Map();
}

export function mockSaveWord(videoId: string, line: Line, i: number): SavedWord | undefined {
  const lemma = line.words.find((w) => w.i === i)?.lemma;
  if (!lemma) return undefined;
  const places = saved.get(lemma) ?? new Set<string>();
  const place = `${videoId}:${line.index}`;
  const already = places.has(place);
  places.add(place);
  saved.set(lemma, places);
  const status = mockWordStatus(lemma);
  if (status === "unknown" || status === "ignored") statuses.set(lemma, "learning");
  return { language: "de", lemma, status: mockWordStatus(lemma), connections: places.size, already_saved: already };
}

export function mockSavedHere(lemma: string, videoId: string, index: number): boolean {
  return saved.get(lemma)?.has(`${videoId}:${index}`) ?? false;
}

export function setMockWordStatus(lemma: string, status: WordStatus) {
  statuses.set(lemma, status);
}

export function mockWordStatus(lemma: string): WordStatus {
  return statuses.get(lemma) ?? "known";
}

function glossOf(lemma: string): Pick<PackWord, "gloss" | "gloss_language" | "source" | "rank" | "pos" | "gender" | "plural" | "flags" | "parts"> {
  const known = DICTIONARY[lemma];
  if (known) {
    const first = known.entries[0]!;
    return {
      gloss: known.gloss,
      gloss_language: "en",
      source: "dictionary",
      rank: known.rank,
      pos: first.pos,
      gender: first.gender,
      plural: first.plural,
      flags: first.flags,
      parts: [],
    };
  }
  const ai = AI_WORDS[lemma];
  return {
    gloss: ai?.gloss ?? null,
    gloss_language: ai?.gloss ? "en" : null,
    source: ai ? "ai" : null,
    rank: null,
    pos: ai?.pos ?? null,
    gender: ai?.gender ?? null,
    plural: null,
    flags: [],
    parts: ai?.parts ?? [],
  };
}

export const MOCK_OWN_TRANSLATIONS: Record<string, string> = { Hafen: "harbour (where we meet)" };

export function mockWordPack(videoId: string, lines: readonly Line[]): WordPack {
  const counts = new Map<string, number>();
  for (const line of lines)
    for (const word of line.words)
      if (word.lemma) counts.set(word.lemma, (counts.get(word.lemma) ?? 0) + 1);
  return {
    video_id: videoId,
    language: "de",
    native_language: "en",
    words: [...counts].map(([lemma, count]) => ({
      lemma,
      count,
      ...glossOf(lemma),
      status: mockWordStatus(lemma),
      own_translation: MOCK_OWN_TRANSLATIONS[lemma] ?? null,
    })),
  };
}

export function mockWordLookup(videoId: string, line: Line, i: number): WordLookup | undefined {
  const word = line.words.find((w) => w.i === i);
  if (!word) return undefined;
  const base = {
    video_id: videoId,
    line_index: line.index,
    line: { text: line.text, translation: line.translation },
    word: { i, text: word.text, pos: null, morph: MORPH[word.text] ?? null },
    language: "de",
    native_language: "en",
  };
  if (!word.lemma)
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
  const packed = glossOf(word.lemma);
  return {
    ...base,
    lemma: word.lemma,
    status: mockWordStatus(word.lemma),
    rank: packed.rank,
    gloss: packed.gloss,
    gloss_language: packed.gloss_language,
    entries: DICTIONARY[word.lemma]?.entries ?? [],
    forms: (FORMS_OF[word.lemma] ?? []).map((f) => ({ ...f, pos: DICTIONARY[word.lemma!]!.entries[0]!.pos })),
    split: SPLITS[word.lemma] ?? null,
    phrase: phraseOf(line, word.lemma),
    ai: AI_WORDS[word.lemma] ?? null,
    connections: saved.get(word.lemma)?.size ?? 0,
    saved_here: saved.get(word.lemma)?.has(`${videoId}:${line.index}`) ?? false,
    personal: mockPersonal(word.lemma),
  };
}

export function mockWordUses(lines: readonly Line[], lemma: string): WordUses {
  return {
    lemma,
    uses: lines.flatMap((line) => {
      const words = line.words.filter((word) => word.lemma === lemma);
      return words.length === 0
        ? []
        : [{ line_index: line.index, i: words[0]!.i, start_ms: line.start_ms, text: line.text, marks: words.map((w) => w.text) }];
    }),
  };
}

const term = (word: string, gloss: string | null, extra: Partial<RelatedTerm> = {}): RelatedTerm => ({
  word,
  tags: [],
  note: null,
  gloss,
  gloss_source: gloss ? "dictionary" : null,
  rank: null,
  ...extra,
});
const ai = { gloss_source: "ai" } as const;

const RELATIONS: Record<string, Omit<EntryRelations, "word" | "pos">> = {
  anfangen: {
    phrases: [term("von vorn anfangen", "to start over", ai), term("nichts anfangen können mit", "to not know what to do with")],
    related: [
      term("Anfang", "start, beginning", { tags: ["masculine"], rank: 312 }),
      term("Anfänger", "beginner", { tags: ["masculine"], rank: 4810 }),
      term("anfänglich", "initial"),
      term("Anfängerkurs", "beginners' course", ai),
    ],
    synonyms: [term("beginnen", "to begin", { rank: 700 }), term("starten", "to start", { tags: ["less formal"] })],
    antonyms: [term("aufhören", "to stop"), term("beenden", "to end")],
  },
  Hafen: {
    phrases: [term("in den Hafen der Ehe einlaufen", "to get married")],
    related: [term("Hafenstadt", "port city"), term("Hafenrundfahrt", "harbour tour", ai), term("Fischereihafen", null)],
    synonyms: [],
    antonyms: [],
  },
};

const CONSTRUCTION: Record<string, Omit<EntryEtymology, "word" | "pos">> = {
  anfangen: {
    gloss: "to begin, to start",
    source: "split",
    parts: [
      { word: "an-", kind: "prefix", pos: "prefix", gloss: "on, at" },
      { word: "fangen", kind: "word", pos: "verb", gloss: "to catch" },
    ],
  },
};

export function mockWordRelations(lemma: string): WordRelations {
  const word = DICTIONARY[lemma];
  return {
    entries: (word?.entries ?? []).map((entry) => ({
      word: entry.word,
      pos: entry.pos,
      ...(RELATIONS[lemma] ?? { phrases: [], related: [], synonyms: [], antonyms: [] }),
    })),
  };
}

const USAGE_NOTES: Record<string, string> = {
  "Hafen|noun|0": "Neutral, everyday word; for a big commercial port Germans also say Hafen, not Port.",
};

export function mockWordUsage(ref: SenseRef): WordUsage | undefined {
  const entry = Object.values(DICTIONARY)
    .flatMap((word) => word.entries)
    .find((e) => e.word === ref.entry_word && e.pos === ref.entry_pos);
  const found = entry?.senses[ref.sense_index];
  if (!found) return undefined;
  const labels = usageLabels(found.tags);
  if (labels.length > 0) return { tip: { labels, note: null, source: "dictionary" }, reason: null };
  const note = USAGE_NOTES[`${ref.entry_word}|${ref.entry_pos}|${ref.sense_index}`];
  return { tip: note ? { labels: [], note, source: "ai" } : null, reason: null };
}

export function mockWordEtymology(lemma: string): WordEtymology {
  const word = DICTIONARY[lemma];
  return {
    entries: CONSTRUCTION[lemma] && word?.entries[0]
      ? [{ word: word.entries[0].word, pos: word.entries[0].pos, ...CONSTRUCTION[lemma] }]
      : [],
  };
}

export function mockSavedWords(videoId: string, lines: readonly Line[]): SavedVideoWords {
  const words = [...saved].flatMap(([lemma, places]) => {
    const first = lines
      .filter((line) => places.has(`${videoId}:${line.index}`))
      .sort((a, b) => a.start_ms - b.start_ms)[0];
    if (!first) return [];
    const marks: { start: number; end: number }[] = [];
    let from = 0;
    for (const word of first.words) {
      const start = first.text.indexOf(word.text, from);
      if (start < 0) continue;
      from = start + word.text.length;
      if (word.lemma === lemma) marks.push({ start, end: start + word.text.replace(/[^\p{L}]+$/u, "").length });
    }
    return [
      {
        word_id: mockWordIdOf(lemma),
        lemma,
        own_translation: mockPersonal(lemma)?.own_translation ?? null,
        meaning_gloss: null,
        start_ms: first.start_ms,
        sentence: first.text,
        marks,
      },
    ];
  });
  return { words: words.sort((a, b) => a.start_ms - b.start_ms) };
}
