import {
  NOTEBOOK_PAGE_SIZE,
  type BulkWordAction,
  type BulkWordsResult,
  type GrammarGender,
  type GrammarPos,
  type NotebookListRef,
  type NotebookPage,
  type NotebookSort,
  type NotebookWord,
  type VerbFeature,
  type WordStatus,
} from "@linguastream/contracts";

const id = (group: string, n: number) => `0190f3c2-7d1a-7c00-8${group}00-${String(n).padStart(12, "0")}`;
const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";
const COOKING = "0190f3c2-7d1a-7c00-8a00-000000000002";

export const MOCK_NOTEBOOK_LISTS: NotebookListRef[] = [
  { id: id("e", 1), name: "Hamburg trip", icon: "H", color: "#83BAE7" },
  { id: id("e", 2), name: "Kitchen", icon: "K", color: "#FFB4A3" },
  { id: id("e", 3), name: "Verbs with prefixes", icon: "V", color: "#9EE6B8" },
];

const [HAMBURG, KITCHEN, VERBS] = MOCK_NOTEBOOK_LISTS as [NotebookListRef, NotebookListRef, NotebookListRef];

type Seed = [lemma: string, gloss: string, status: WordStatus, rank: number | null, before: string, after: string, video: string, ms: number, places: number, lists: NotebookListRef[], own?: boolean];

const SEEDS: Seed[] = [
  ["unbedingt", "absolutely, definitely", "learning", 1240, "Man sollte es ", " warm essen.", VIDEO, 17_000, 3, [HAMBURG], true],
  ["Franzbrötchen", "cinnamon pastry from Hamburg", "unknown", null, "Das ", " ist hier fast schon eine Religion.", VIDEO, 13_000, 1, [HAMBURG]],
  ["anfangen", "to start, to begin", "unknown", 312, "Wir fangen am Hafen ", ".", VIDEO, 4_000, 4, [VERBS]],
  ["Ahnung", "idea, clue", "learning", 1388, "Ich hatte keine ", ", was mich erwartet.", VIDEO, 9_000, 2, []],
  ["umrühren", "to stir", "known", 4120, "Jetzt alles gut ", ".", COOKING, 401_000, 2, [KITCHEN, VERBS]],
  ["Hafen", "harbour, port", "learning", 2810, "Wir fangen am ", " an.", VIDEO, 9_000, 5, [HAMBURG]],
  ["Zimtschnecke", "cinnamon roll", "unknown", null, "Es ist ein bisschen wie eine ", ".", VIDEO, 21_000, 1, [HAMBURG, KITCHEN]],
  ["ruhig", "quiet, calm", "known", 1610, "Es ist dort noch ", ".", VIDEO, 9_500, 1, []],
  ["Teig", "dough", "learning", 6120, "Der ", " muss ruhen.", COOKING, 125_000, 2, [KITCHEN]],
  ["abschmecken", "to season to taste", "ignored", 15_400, "Zum Schluss ", ".", COOKING, 610_000, 1, [KITCHEN, VERBS]],
];

const GRAMMAR: Record<string, { pos: string; gender?: string; flags?: string[] }> = {
  unbedingt: { pos: "adv" },
  Franzbrötchen: { pos: "noun", gender: "n" },
  anfangen: { pos: "verb", flags: ["separable"] },
  Ahnung: { pos: "noun", gender: "f" },
  umrühren: { pos: "verb", flags: ["separable"] },
  Hafen: { pos: "noun", gender: "m" },
  Zimtschnecke: { pos: "noun", gender: "f" },
  ruhig: { pos: "adj" },
  Teig: { pos: "noun", gender: "m" },
  abschmecken: { pos: "verb", flags: ["separable"] },
};

const SEED_OF = new Map<string, string>();

function fitsGrammar(wordId: string, { pos, gender, verb }: Pick<MockNotebookQuery, "pos" | "gender" | "verb">): boolean {
  const grammar = GRAMMAR[SEED_OF.get(wordId) ?? ""];
  if (!pos && !gender && !verb) return true;
  if (!grammar) return false;
  const main = ["noun", "verb", "adj", "adv"];
  if (pos && (pos === "other" ? main.includes(grammar.pos) : grammar.pos !== pos)) return false;
  if (gender && grammar.gender !== gender) return false;
  const flag = verb === "sein" ? "aux-sein" : verb;
  return !flag || (grammar.pos === "verb" && (grammar.flags ?? []).includes(flag));
}

const WORDS: NotebookWord[] = SEEDS.flatMap((seed, k) => {
  const [lemma, gloss, status, rank, before, after, video, ms, places, lists, own] = seed;
  const base = (n: number, suffix = ""): NotebookWord => ({
    word_id: id("d", k * 10 + n),
    lemma: lemma + suffix,
    status,
    pos: null,
    gloss,
    gloss_language: "en",
    gloss_own: own ?? false,
    rank: rank && rank + n,
    added_at: new Date(Date.UTC(2026, 10, 30 - k * 3 - n, 9)).toISOString(),
    connections: n === 2 ? 0 : places,
    latest: n === 2 ? null : {
      id: id("f", k * 10 + n),
      video_id: video,
      youtube_video_id: video === VIDEO ? "mock-hamburg" : "mock-kochen",
      video_title: video === VIDEO ? "Ein Tag in Hamburg" : "Kochen mit Oma",
      start_ms: ms,
      sentence: before + lemma + suffix + after,
      marks: [{ start: before.length, end: before.length + lemma.length + suffix.length }],
    },
    lists,
  });
  const made = [base(0), base(1, "chen"), base(2, "e")];
  for (const word of made) SEED_OF.set(word.word_id, lemma);
  return made;
});

let deleted = new Set<string>();
let statuses = new Map<string, WordStatus>();
let added = new Map<string, NotebookListRef[]>();

export function resetMockNotebook() {
  deleted = new Set();
  statuses = new Map();
  added = new Map();
}

const current = (w: NotebookWord): NotebookWord => ({
  ...w,
  status: statuses.get(w.word_id) ?? w.status,
  lists: [...w.lists, ...(added.get(w.word_id) ?? [])],
});

export function mockNotebookWord(wordId: string): NotebookWord | undefined {
  const word = WORDS.find((w) => w.word_id === wordId && !deleted.has(w.word_id));
  return word && current(word);
}

export function mockBulkWords(ids: readonly string[], action: BulkWordAction): BulkWordsResult {
  const own = ids.filter((wordId) => mockNotebookWord(wordId));
  if (action.type === "set_status") for (const wordId of own) statuses.set(wordId, action.status);
  if (action.type === "delete") for (const wordId of own) deleted.add(wordId);
  if (action.type === "add_to_list") {
    const list = MOCK_NOTEBOOK_LISTS.find((l) => l.id === action.list_id);
    const fresh = own.filter((wordId) => list && !mockNotebookWord(wordId)!.lists.includes(list));
    for (const wordId of fresh) added.set(wordId, [...(added.get(wordId) ?? []), list!]);
    return { action: action.type, affected: fresh.length };
  }
  return { action: action.type, affected: own.length };
}

export function mockAnkiExport(ids: readonly string[]): string {
  const rows = ids.flatMap((wordId) => {
    const word = mockNotebookWord(wordId);
    return word ? [[word.lemma, [word.gloss, word.latest?.sentence].filter(Boolean).join("<br><br>"), "linguastream"].join("\t")] : [];
  });
  return ["#separator:tab", "#html:true", "#tags column:3", ...rows].join("\n") + "\n";
}

export function mockDeleteNotebookWord(wordId: string): { word_id: string; language: string; lemma: string } | undefined {
  const word = mockNotebookWord(wordId);
  if (!word) return undefined;
  deleted.add(wordId);
  return { word_id: wordId, language: "de", lemma: word.lemma };
}

const VIDEOS: Record<string, NonNullable<NotebookPage["video"]>> = {
  [VIDEO]: { id: VIDEO, title: "Ein Tag in Hamburg", youtube_video_id: "mock-hamburg", channel_name: "Nordlicht Reisen" },
  [COOKING]: { id: COOKING, title: "Kochen mit Oma", youtube_video_id: "mock-kochen", channel_name: "Omas Küche" },
};

export interface MockNotebookQuery {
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
  sort?: NotebookSort;
  page?: number;
}

export function mockNotebook({
  status,
  video,
  list,
  saved,
  q,
  from,
  to,
  pos,
  gender,
  verb,
  sort = "newest",
  page = 0,
}: MockNotebookQuery): NotebookPage {
  const text = q?.trim().toLowerCase();
  const words = WORDS.filter((w) => !deleted.has(w.word_id)).map(current);
  const filtered = words.filter(
    (w) =>
      (!video || w.latest?.video_id === video) &&
      (!saved || (saved === "yes") === w.connections > 0) &&
      (!list || w.lists.some((l) => l.id === list)) &&
      (!text || w.lemma.toLowerCase().includes(text) || (w.gloss_own && w.gloss?.toLowerCase().includes(text))) &&
      (!from || w.added_at.slice(0, 10) >= from) &&
      (!to || w.added_at.slice(0, 10) <= to) &&
      fitsGrammar(w.word_id, { pos, gender, verb }),
  );
  const shown = filtered
    .filter((w) => !status || w.status === status)
    .sort((a, b) =>
      sort === "frequent"
        ? (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.lemma.localeCompare(b.lemma, "de")
        : sort === "az"
          ? a.lemma.localeCompare(b.lemma, "de")
          : b.added_at.localeCompare(a.added_at),
    );
  const count = (s: WordStatus) => filtered.filter((w) => w.status === s).length;
  return {
    items: shown.slice(page * NOTEBOOK_PAGE_SIZE, (page + 1) * NOTEBOOK_PAGE_SIZE),
    page,
    page_size: NOTEBOOK_PAGE_SIZE,
    total: shown.length,
    counts: { all: filtered.length, unknown: count("unknown"), learning: count("learning"), known: count("known"), ignored: count("ignored") },
    vocabulary_total: words.length,
    video: (video && VIDEOS[video]) || null,
    lists: MOCK_NOTEBOOK_LISTS.map((l) => ({ ...l, count: words.filter((w) => w.lists.some((x) => x.id === l.id)).length })),
  };
}
