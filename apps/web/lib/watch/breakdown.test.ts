import type { LineGrammar } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { mockLineGrammar } from "@/mocks/fixtures/grammar";
import { articleColumn, caseExplanation, grammarSegments, grammarSummary, verbLabel, verbShortLabel } from "./breakdown";

describe("grammar view helpers", () => {
  it("groups the line into phrase chips and plain words with their verb", () => {
    const segments = grammarSegments(mockLineGrammar(0));
    expect(segments.map((s) => (s.kind === "phrase" ? `[${s.words.map((w) => w.text).join(" ")}]` : s.word.text))).toEqual([
      "[Dieser Geruch]",
      "erinnert",
      "[mich]",
      "[an meine Kindheit]",
      "[auf dem Land.]",
    ]);
    expect(segments[1]).toMatchObject({ kind: "word", verb: { i: 2 }, particleOf: null });
  });

  it("marks a separable particle", () => {
    const grammar: LineGrammar = {
      line_index: 0,
      words: [
        { i: 0, text: "Wir", gender: null },
        { i: 1, text: "fangen", gender: null },
        { i: 2, text: "an", gender: null },
      ],
      phrases: [],
      verbs: [{ i: 1, person: 1, number: "plur", stem: "fang", ending: "en", position: "second", particle: 2 }],
    };
    expect(grammarSegments(grammar)[2]).toMatchObject({ kind: "word", particleOf: { i: 1 } });
  });

  it("labels verbs, explains cases and sums the line up", () => {
    const grammar = mockLineGrammar(0);
    expect(verbLabel(grammar.verbs[0]!)).toBe("3rd ps. sg. · 2nd place");
    expect(verbLabel({ ...grammar.verbs[0]!, person: null, position: "end" })).toBe("end of clause");
    expect(verbLabel({ ...grammar.verbs[0]!, person: null, position: null })).toBe("verb");
    expect(verbShortLabel(grammar.verbs[0]!)).toBe("3rd sg.");
    expect(verbShortLabel({ ...grammar.verbs[0]!, person: 1, number: "plur" })).toBe("1st pl.");
    expect(verbShortLabel({ ...grammar.verbs[0]!, number: null })).toBe("verb");
    expect(caseExplanation({ ...grammar.phrases[0]!, reason: "preposition", cue: "mit", case: "Dat" })).toBe("Dative: fixed by “mit”");
    expect(caseExplanation(grammar.phrases[3]!)).toBe("Dative: “dem” only fits the dative");
    expect(caseExplanation(grammar.phrases[0]!)).toBe("Nominative (probably): the parser's reading, which can be wrong");
    expect(grammarSummary(grammar)).toBe("erinnert · 3rd ps. sg. · 2nd place · 4 phrases");
    expect(grammarSummary({ ...grammar, verbs: [], phrases: [] })).toBe("no case phrases");
  });

  it("picks the article column from gender and number", () => {
    expect(articleColumn({ gender: "m", plural: false })).toBe(0);
    expect(articleColumn({ gender: "n", plural: false })).toBe(2);
    expect(articleColumn({ gender: null, plural: true })).toBe(3);
    expect(articleColumn({ gender: null, plural: false })).toBeNull();
  });
});
