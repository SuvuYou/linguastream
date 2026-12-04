import type { LineGrammar } from "@linguastream/contracts";

const WORDS: [text: string, gender: "m" | "f" | "n" | null][] = [
  ["Dieser", null],
  ["Geruch", "m"],
  ["erinnert", null],
  ["mich", null],
  ["an", null],
  ["meine", null],
  ["Kindheit", "f"],
  ["auf", null],
  ["dem", null],
  ["Land.", "n"],
];

export function mockLineGrammar(index: number): LineGrammar {
  return {
    line_index: index,
    words: WORDS.map(([text, gender], i) => ({ i, text, gender })),
    phrases: [
      { words: [0, 1], case: "Nom", solid: false, reason: "parser", cue: null, gender: "m", plural: false },
      { words: [3], case: "Acc", solid: true, reason: "form", cue: "mich", gender: null, plural: false },
      { words: [4, 5, 6], case: "Acc", solid: false, reason: "parser", cue: null, gender: "f", plural: false },
      { words: [7, 8, 9], case: "Dat", solid: true, reason: "form", cue: "dem", gender: "n", plural: false },
    ],
    verbs: [{ i: 2, person: 3, number: "sing", stem: "erinner", ending: "t", position: "second", particle: null }],
  };
}
