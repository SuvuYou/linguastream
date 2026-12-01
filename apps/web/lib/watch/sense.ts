import type { DictionarySense, SensePick, WordLookup } from "@linguastream/contracts";

export function pickedSense(lookup: WordLookup | undefined, pick: SensePick | null | undefined): DictionarySense | null {
  if (!lookup || !pick) return null;
  const entry = lookup.entries.find((e) => e.word === pick.entry_word && e.pos === pick.entry_pos);
  return entry?.senses[pick.sense_index] ?? null;
}

type SenseRef = Pick<SensePick, "entry_word" | "entry_pos" | "sense_index">;

export function isPicked(pick: SenseRef | null | undefined, word: string, pos: string, index: number): boolean {
  return !!pick && pick.entry_word === word && pick.entry_pos === pos && pick.sense_index === index;
}

export function contextGloss(lookup: WordLookup | undefined, pick: SensePick | null | undefined): string | null {
  if (!pick || pick.source === "single") return null;
  return pick.gloss ?? pickedSense(lookup, pick)?.gloss.split(/[;(]/)[0]!.trim() ?? null;
}

export function senseCount(lookup: WordLookup | undefined): number {
  return lookup?.entries.reduce((sum, e) => sum + e.senses.length, 0) ?? 0;
}
