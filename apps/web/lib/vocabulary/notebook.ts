import { GrammarGender, GrammarPos, NotebookSort, VerbFeature, WordStatus } from "@linguastream/contracts";

export interface NotebookFilters {
  status: WordStatus | null;
  list: string | null;
  video: string | null;
  saved: "yes" | "no" | null;
  q: string;
  from: string | null;
  to: string | null;
  pos: GrammarPos | null;
  gender: GrammarGender | null;
  verb: VerbFeature | null;
  sort: NotebookSort;
  page: number;
}

export type GrammarFilters = Pick<NotebookFilters, "pos" | "gender" | "verb">;

export const POS_FILTER_LABELS: Record<GrammarPos, string> = {
  noun: "Nouns",
  verb: "Verbs",
  adj: "Adjectives",
  adv: "Adverbs",
  other: "Other words",
};

export const GENDER_FILTER_LABELS: Record<GrammarGender, string> = { m: "der", f: "die", n: "das" };

export const VERB_FILTER_LABELS: Record<VerbFeature, string> = {
  separable: "Separable verbs",
  reflexive: "Reflexive verbs",
  sein: "Perfect with sein (ist gefahren)",
};

export function grammarPatch(current: GrammarFilters, change: Partial<GrammarFilters>): GrammarFilters {
  if (change.gender) return { pos: "noun", gender: change.gender, verb: null };
  if (change.verb) return { pos: "verb", gender: null, verb: change.verb };
  const next = { ...current, ...change };
  if (next.pos !== "noun") next.gender = null;
  if (next.pos !== "verb") next.verb = null;
  return next;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export function readFilters(params: URLSearchParams): NotebookFilters {
  const status = WordStatus.safeParse(params.get("status"));
  const sort = NotebookSort.safeParse(params.get("sort"));
  const page = Number(params.get("page"));
  const id = (key: string) => {
    const value = params.get(key);
    return value && UUID.test(value) ? value : null;
  };
  const date = (key: string) => {
    const value = params.get(key);
    return value && DATE.test(value) ? value : null;
  };
  return {
    status: status.success ? status.data : null,
    list: id("list"),
    video: id("video"),
    saved: params.get("saved") === "yes" ? "yes" : params.get("saved") === "no" ? "no" : null,
    q: params.get("q")?.trim() ?? "",
    from: date("from"),
    to: date("to"),
    ...grammarPatch(
      { pos: null, gender: null, verb: null },
      {
        pos: GrammarPos.safeParse(params.get("pos")).data ?? null,
        gender: GrammarGender.safeParse(params.get("gender")).data ?? null,
        verb: VerbFeature.safeParse(params.get("verb")).data ?? null,
      },
    ),
    sort: sort.success ? sort.data : "newest",
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
  };
}

export function writeFilters(filters: NotebookFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.list) params.set("list", filters.list);
  if (filters.video) params.set("video", filters.video);
  if (filters.saved) params.set("saved", filters.saved);
  if (filters.q) params.set("q", filters.q);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.pos) params.set("pos", filters.pos);
  if (filters.gender) params.set("gender", filters.gender);
  if (filters.verb) params.set("verb", filters.verb);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page > 0) params.set("page", String(filters.page + 1));
  return params.toString();
}

export function hasNarrowingFilters(filters: NotebookFilters): boolean {
  return Boolean(
    filters.status || filters.list || filters.video || filters.saved || filters.q || filters.from || filters.to || filters.pos,
  );
}
