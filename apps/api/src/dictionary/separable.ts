import type { WordSplit } from "@linguastream/contracts";
import type { StoredWord } from "../processing/analyse/analyse";

const letters = (text: string) => text.replace(/[^\p{L}]/gu, "");

export function separableSplit(
  word: StoredWord,
  words: readonly StoredWord[],
  nearby: readonly StoredWord[],
): { split: WordSplit; verb: StoredWord } | null {
  const all = [...words, ...nearby];
  const isParticle = word.particle_of !== undefined;
  const verb = isParticle ? all.find((w) => w.i === word.particle_of) : word;
  const particle = isParticle ? word : all.find((w) => w.particle_of === word.i);
  const lemma = verb?.lemma;
  if (!verb || !particle || !lemma) return null;
  const prefix = letters(particle.text).toLowerCase();
  if (!prefix || !lemma.toLowerCase().startsWith(prefix) || lemma.length === prefix.length) return null;
  return {
    split: { verb: letters(verb.text), particle: letters(particle.text), prefix, base: lemma.slice(prefix.length) },
    verb,
  };
}
