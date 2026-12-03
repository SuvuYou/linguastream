import { describe, expect, it } from "vitest";
import { hasNarrowingFilters, readFilters, writeFilters } from "./notebook";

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
});
