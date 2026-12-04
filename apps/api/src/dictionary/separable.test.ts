import { describe, expect, it } from "vitest";
import type { StoredWord } from "../processing/analyse/analyse";
import { separableSplit } from "./separable";

const w = (i: number, text: string, lemma: string, extra: Partial<StoredWord> = {}): StoredWord => ({
  i,
  text,
  start_ms: i * 100,
  lemma,
  ...extra,
});

const fangen = w(1, "fangen", "anfangen", { pos: "VERB", morph: "Person=1" });
const an = w(4, "an,", "anfangen", { pos: "ADP", particle_of: 1 });

describe("separableSplit", () => {
  it("splits from the verb or the particle, in the same line", () => {
    const words = [w(0, "Wir", "wir"), fangen, w(2, "am", "an"), w(3, "Hafen", "Hafen"), an];
    const split = { verb: "fangen", particle: "an", prefix: "an", base: "fangen" };
    expect(separableSplit(fangen, words, [])).toEqual({ split, verb: fangen });
    expect(separableSplit(an, words, [])).toEqual({ split, verb: fangen });
  });

  it("finds the partner in a neighbouring line", () => {
    expect(separableSplit(an, [an], [w(0, "Wir", "wir"), fangen])?.split.base).toBe("fangen");
    expect(separableSplit(fangen, [fangen], [an])?.split.particle).toBe("an");
  });

  it("has no split for plain words, missing partners or a lemma without the prefix", () => {
    expect(separableSplit(w(3, "Hafen", "Hafen"), [w(3, "Hafen", "Hafen")], [])).toBeNull();
    expect(separableSplit(an, [an], [])).toBeNull();
    const odd = w(1, "geht", "gehen");
    expect(separableSplit(w(2, "los", "gehen", { particle_of: 1 }), [odd], [])).toBeNull();
    expect(separableSplit(w(2, "an", "an", { particle_of: 1 }), [w(1, "x", "an")], [])).toBeNull();
  });
});
