import { describe, expect, it } from "vitest";
import { grammarPatch, hasNarrowingFilters, readFilters, writeFilters } from "./notebook";

const ID = "0190f3c2-7d1a-7c00-8e00-000000000001";

describe("notebook URL state", () => {
  it("reads defaults and drops bad values", () => {
    expect(readFilters(new URLSearchParams("status=mastered&list=x&from=1.1.2026&sort=random&page=-2"))).toEqual({
      status: null,
      list: null,
      video: null,
      saved: null,
      q: "",
      from: null,
      to: null,
      pos: null,
      gender: null,
      verb: null,
      sort: "newest",
      page: 0,
    });
  });

  it("round-trips every filter with a 1-based page in the URL", () => {
    const filters = readFilters(new URLSearchParams(`status=known&list=${ID}&video=${ID}&saved=no&q=%20hafen%20&from=2026-11-01&to=2026-11-30&sort=az&page=3`));
    expect(filters).toMatchObject({ status: "known", saved: "no", q: "hafen", sort: "az", page: 2 });
    expect(writeFilters(filters)).toBe(`status=known&list=${ID}&video=${ID}&saved=no&q=hafen&from=2026-11-01&to=2026-11-30&sort=az&page=3`);
    expect(writeFilters(readFilters(new URLSearchParams("")))).toBe("");
    expect(hasNarrowingFilters(filters)).toBe(true);
    expect(hasNarrowingFilters({ ...readFilters(new URLSearchParams("sort=az&page=2")) })).toBe(false);
  });

  it("round-trips grammar filters, a gender implying nouns and a verb feature implying verbs", () => {
    expect(readFilters(new URLSearchParams("gender=f"))).toMatchObject({ pos: "noun", gender: "f", verb: null });
    expect(readFilters(new URLSearchParams("pos=adj&verb=sein"))).toMatchObject({ pos: "verb", gender: null, verb: "sein" });
    expect(readFilters(new URLSearchParams("pos=pronoun&gender=x"))).toMatchObject({ pos: null, gender: null, verb: null });
    const filters = readFilters(new URLSearchParams("pos=noun&gender=n"));
    expect(writeFilters(filters)).toBe("pos=noun&gender=n");
    expect(hasNarrowingFilters(filters)).toBe(true);
  });
});

describe("grammar filter couplings", () => {
  const none = { pos: null, gender: null, verb: null };

  it("sets the part of speech a gender or verb feature belongs to", () => {
    expect(grammarPatch(none, { gender: "m" })).toEqual({ pos: "noun", gender: "m", verb: null });
    expect(grammarPatch({ pos: "noun", gender: "m", verb: null }, { verb: "separable" })).toEqual({
      pos: "verb",
      gender: null,
      verb: "separable",
    });
  });

  it("clears what no longer fits when the part of speech changes, and keeps what does", () => {
    expect(grammarPatch({ pos: "noun", gender: "f", verb: null }, { pos: "adj" })).toEqual({ pos: "adj", gender: null, verb: null });
    expect(grammarPatch({ pos: "verb", gender: null, verb: "sein" }, { pos: null })).toEqual(none);
    expect(grammarPatch({ pos: "noun", gender: "f", verb: null }, { pos: "noun" })).toEqual({ pos: "noun", gender: "f", verb: null });
    expect(grammarPatch({ pos: "noun", gender: "f", verb: null }, { gender: null })).toEqual({ pos: "noun", gender: null, verb: null });
  });
});
