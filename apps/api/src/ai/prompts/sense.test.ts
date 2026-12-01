import { describe, expect, it } from "vitest";
import { isRelationGloss, parseSense, senseInstruction, senseMessage, type SenseQuestion } from "./sense";

const question: SenseQuestion = {
  sentence: "Ich mag es, aber es ist teuer.",
  word: "aber",
  lemma: "aber",
  senses: [
    { n: 1, pos: "adv", gloss: "again" },
    { n: 2, pos: "conj", gloss: "but" },
  ],
};

describe("sense prompt", () => {
  it("asks in English for a sense number and a short gloss in the native language", () => {
    expect(senseInstruction("de", "uk")).toContain("German");
    expect(senseInstruction("de", "uk")).toContain("Ukrainian");
    expect(JSON.parse(senseMessage(question))).toEqual(question);
  });

  it("accepts a listed sense with a short gloss, also inside a code fence", () => {
    expect(parseSense('{"n": 2, "gloss": " але "}', question)).toEqual({ n: 2, gloss: "але" });
    expect(parseSense('```json\n{"n": 1}\n```', question)).toEqual({ n: 1, gloss: null });
    expect(parseSense(`{"n": 2, "gloss": "${"x".repeat(61)}"}`, question)).toEqual({ n: 2, gloss: null });
  });

  it("rejects unknown senses and broken answers", () => {
    expect(parseSense('{"n": 3, "gloss": "x"}', question)).toBeNull();
    expect(parseSense("but", question)).toBeNull();
    expect(parseSense('{"gloss": "але"}', question)).toBeNull();
  });

  it("tells grammatical relation senses from meanings", () => {
    expect(isRelationGloss("nominalization of gut")).toBe(true);
    expect(isRelationGloss("superlative degree of gut")).toBe(true);
    expect(isRelationGloss("(colloquial) diminutive of Haus")).toBe(true);
    expect(isRelationGloss("female equivalent of Lehrer")).toBe(true);
    expect(isRelationGloss("the best")).toBe(false);
    expect(isRelationGloss("piece of cake")).toBe(false);
    expect(isRelationGloss("to get rid of something")).toBe(false);
  });

  it("warns against copying relation senses into the translation", () => {
    expect(senseInstruction("de", "uk")).toContain("nominalization of gut");
  });
});
