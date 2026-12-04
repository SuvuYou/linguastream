import type { DictionaryEntry } from "@linguastream/contracts";

export function syllabified(word: string, entries: readonly DictionaryEntry[]): string {
  const parts = entries[0]?.syllables ?? [];
  if (parts.length < 2 || parts.join("").toLowerCase() !== word.toLowerCase()) return word;
  let at = 0;
  return parts
    .map((part) => {
      const piece = word.slice(at, at + part.length);
      at += part.length;
      return piece;
    })
    .join("·");
}

export function firstIpa(entries: readonly DictionaryEntry[]): string | null {
  return entries[0]?.ipa[0] ?? null;
}
