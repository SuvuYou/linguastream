import type { DictionaryEntry, DictionarySense, PersonalMeaning, SenseRef } from "@linguastream/contracts";

export function sameSense(a: SenseRef, b: SenseRef): boolean {
  return a.entry_word === b.entry_word && a.entry_pos === b.entry_pos && a.sense_index === b.sense_index;
}

export function senseOf(entries: readonly DictionaryEntry[], ref: SenseRef): DictionarySense | null {
  const entry = entries.find((e) => e.word === ref.entry_word && e.pos === ref.entry_pos);
  return entry?.senses[ref.sense_index] ?? null;
}

export function senseRefFor(entries: readonly DictionaryEntry[], pick: SenseRef | null | undefined): SenseRef | null {
  if (pick) return { entry_word: pick.entry_word, entry_pos: pick.entry_pos, sense_index: pick.sense_index };
  const total = entries.reduce((sum, e) => sum + e.senses.length, 0);
  const only = entries.find((e) => e.senses.length > 0);
  return total === 1 && only ? { entry_word: only.word, entry_pos: only.pos, sense_index: 0 } : null;
}

export function senseTranslation(
  personal: PersonalMeaning | null | undefined,
  ref: SenseRef | null,
  entries: readonly DictionaryEntry[],
) {
  if (!personal || !ref) return null;
  const found = personal.sense_translations.find((t) => sameSense(t, ref));
  return found && senseOf(entries, ref)?.gloss === found.gloss ? found : null;
}

export interface PersonalText {
  text: string;
  scope: "sense" | "word";
}

export function personalTranslation(
  personal: PersonalMeaning | null | undefined,
  ref: SenseRef | null,
  entries: readonly DictionaryEntry[],
): PersonalText | null {
  const sense = senseTranslation(personal, ref, entries);
  if (sense) return { text: sense.text, scope: "sense" };
  return personal?.own_translation ? { text: personal.own_translation, scope: "word" } : null;
}

export interface EditableSense {
  ref: SenseRef;
  gloss: string;
  number: number;
}

export function editableSense(entries: readonly DictionaryEntry[], ref: SenseRef | null): EditableSense | null {
  if (!ref) return null;
  const sense = senseOf(entries, ref);
  return sense ? { ref, gloss: sense.gloss, number: ref.sense_index + 1 } : null;
}
