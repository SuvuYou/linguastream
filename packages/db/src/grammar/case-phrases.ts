export type Case = "Nom" | "Acc" | "Dat" | "Gen";

export interface AnalysedWord {
  i: number;
  text: string;
  lemma?: string | null;
  pos?: string | null;
  morph?: string | null;
  dep?: string | null;
  head?: number | null;
}

export interface CasePhrase {
  words: number[];
  text: string;
  case: Case;
  solid: boolean;
  reason: "preposition" | "form" | "parser";
  cue: string | null;
}

const FIXED_PREPOSITION: Record<string, Case> = Object.fromEntries([
  ...["mit", "nach", "bei", "beim", "seit", "von", "vom", "zu", "zum", "zur", "aus", "gegenüber", "ab", "außer"].map((w) => [w, "Dat"]),
  ...["durch", "für", "gegen", "ohne", "um", "bis", "entlang"].map((w) => [w, "Acc"]),
  ...["wegen", "während", "trotz", "statt", "anstatt", "innerhalb", "außerhalb"].map((w) => [w, "Gen"]),
]);

const UNAMBIGUOUS_FORM: Record<string, Case> = Object.fromEntries([
  ...["dem", "einem", "keinem", "meinem", "deinem", "seinem", "ihrem", "unserem", "eurem", "diesem", "jedem", "welchem", "mir", "dir", "ihm", "ihnen"].map((w) => [w, "Dat"]),
  ...["des", "eines", "keines", "meines", "deines", "seines", "ihres", "unseres"].map((w) => [w, "Gen"]),
  ...["einen", "keinen", "ihn", "mich", "dich", "wen"].map((w) => [w, "Acc"]),
  ...["wem"].map((w) => [w, "Dat"]),
  ...["ich", "du", "er", "wir", "man", "wer"].map((w) => [w, "Nom"]),
]);

const CASES: readonly string[] = ["Nom", "Acc", "Dat", "Gen"];
const HEADS = new Set(["NOUN", "PROPN", "PRON"]);
const MODIFIERS = new Set(["DET", "ADJ", "NUM"]);

export function caseOf(morph: string | null | undefined): Case | null {
  const match = /(?:^|\|)Case=(\w+)/.exec(morph ?? "");
  return match && CASES.includes(match[1]!) ? (match[1] as Case) : null;
}

export function casePhrases(words: readonly AnalysedWord[]): CasePhrase[] {
  const byIndex = new Map(words.map((w) => [w.i, w]));
  const phrases: CasePhrase[] = [];
  for (const head of words) {
    const nominalised =
      (head.pos === "ADJ" || head.pos === "NUM") &&
      words.some((w) => w.head === head.i && w.i !== head.i && w.pos === "DET") &&
      !HEADS.has(byIndex.get(head.head ?? -1)?.pos ?? "");
    if (!HEADS.has(head.pos ?? "") && !nominalised) continue;
    const modifiers = words.filter((w) => w.head === head.i && w.i !== head.i && MODIFIERS.has(w.pos ?? ""));
    const parent = head.head != null && head.head !== head.i ? byIndex.get(head.head) : undefined;
    const preposition = parent?.pos === "ADP" ? parent : undefined;
    const members = [...(preposition ? [preposition] : []), ...modifiers, head].sort((a, b) => a.i - b.i);
    const fixed = preposition ? FIXED_PREPOSITION[preposition.text.toLowerCase()] : undefined;
    const formWord = [...modifiers, head].find((w) => UNAMBIGUOUS_FORM[w.text.toLowerCase()]);
    const form = formWord && UNAMBIGUOUS_FORM[formWord.text.toLowerCase()];
    const parsed = caseOf(head.morph) ?? modifiers.map((w) => caseOf(w.morph)).find(Boolean) ?? null;
    const found: Pick<CasePhrase, "case" | "solid" | "reason" | "cue"> | null = fixed
      ? { case: fixed, solid: true, reason: "preposition", cue: preposition!.text }
      : form
        ? { case: form, solid: true, reason: "form", cue: formWord!.text }
        : parsed
          ? { case: parsed, solid: false, reason: "parser", cue: null }
          : null;
    if (!found) continue;
    phrases.push({ words: members.map((w) => w.i), text: members.map((w) => w.text).join(" "), ...found });
  }
  return phrases;
}
