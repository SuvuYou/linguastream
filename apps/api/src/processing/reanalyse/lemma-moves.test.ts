import type { StoredLine, StoredWord } from "../analyse/analyse";
import { collectChanges, planMoves, type LemmaChanges } from "./lemma-moves";

const w = (i: number, lemma: string, pos = "VERB", extra: Partial<StoredWord> = {}): StoredWord => ({
  i,
  text: lemma,
  start_ms: i * 300,
  lemma,
  pos,
  ...extra,
});
const line = (...words: StoredWord[]): StoredLine[] => [{ index: 0, words }];

describe("collectChanges", () => {
  it("records each changed lemma with the new lemmas it got", () => {
    const changes: LemmaChanges = new Map();
    collectChanges(line(w(0, "ich", "PRON"), w(1, "mussen")), line(w(0, "ich", "PRON"), w(1, "müssen")), changes);
    collectChanges(line(w(5, "mussen")), line(w(5, "müssen")), changes);
    expect(changes).toEqual(new Map([["mussen", new Set(["müssen"])]]));
  });

  it("moves a split join to the verb's new lemma, from the verb and the particle", () => {
    const changes: LemmaChanges = new Map();
    collectChanges(
      line(w(0, "vollfreuen"), w(1, "ich", "PRON"), w(2, "vollfreuen", "ADV", { particle_of: 0 })),
      line(w(0, "freuen"), w(1, "ich", "PRON"), w(2, "voll", "ADV")),
      changes,
    );
    expect(changes).toEqual(new Map([["vollfreuen", new Set(["freuen"])]]));
  });

  it("ignores punctuation, numbers and words without a lemma", () => {
    const changes: LemmaChanges = new Map();
    collectChanges(
      line(w(0, "--", "PUNCT"), w(1, "17", "NUM"), { i: 2, text: "äh", start_ms: 0 }),
      line(w(0, ".", "PUNCT"), w(1, "18", "NUM"), w(2, "äh", "INTJ")),
      changes,
    );
    expect(changes.size).toBe(0);
  });
});

describe("planMoves", () => {
  it("moves a lemma whose changes all agree and that is gone", () => {
    const changes: LemmaChanges = new Map([
      ["mussen", new Set(["müssen"])],
      ["weiß", new Set(["wissen", "weißen"])],
      ["dasein", new Set(["sein"])],
    ]);
    expect(planMoves(changes, new Set(["dasein"]))).toEqual([{ from: "mussen", to: "müssen" }]);
  });
});
