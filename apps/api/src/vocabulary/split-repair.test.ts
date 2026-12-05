import { describe, expect, it } from "vitest";
import type { NearbyLine } from "../dictionary/word-lookup.repository";
import { planSplitRepair } from "./split-repair";

const line = (index: number, words: NearbyLine["words"], translation: string | null = `T${index}`): NearbyLine => ({
  index,
  lineId: `line-${index}`,
  startMs: index * 1000,
  endMs: index * 1000 + 900,
  text: `Zeile ${index}`,
  translation,
  words,
});

const VERB = line(6, [{ i: 11, text: "fiel", start_ms: 0, lemma: "hinfallen", pos: "VERB" }]);
const PARTICLE = line(7, [{ i: 12, text: "hin.", start_ms: 0, lemma: "hinfallen", pos: "ADP", particle_of: 11 }]);
const AFTER = line(8, [{ i: 13, text: "Gut.", start_ms: 0, lemma: "gut", pos: "ADJ" }]);

describe("planSplitRepair", () => {
  it("spans a connection saved on the particle line over the verb line", () => {
    expect(planSplitRepair("hinfallen", PARTICLE, [VERB, AFTER])).toEqual({
      lineId: "line-6",
      nextLineId: "line-7",
      startMs: 6000,
      endMs: 7900,
      sentence: "Zeile 6 Zeile 7",
      translation: "T6 T7",
    });
  });

  it("spans a connection saved on the verb line over the particle line, without a translation if one is missing", () => {
    expect(planSplitRepair("hinfallen", VERB, [line(5, []), { ...PARTICLE, translation: null }])).toMatchObject({
      lineId: "line-6",
      nextLineId: "line-7",
      translation: null,
    });
  });

  it("leaves connections alone when the word is whole in its line or not there", () => {
    const whole = line(7, [
      { i: 20, text: "fiel", start_ms: 0, lemma: "hinfallen", pos: "VERB" },
      { i: 21, text: "hin.", start_ms: 0, lemma: "hinfallen", pos: "ADP", particle_of: 20 },
    ]);
    expect(planSplitRepair("hinfallen", whole, [VERB, AFTER])).toBeNull();
    expect(planSplitRepair("gut", PARTICLE, [VERB, AFTER])).toBeNull();
    expect(planSplitRepair("hinfallen", AFTER, [PARTICLE])).toBeNull();
  });
});
