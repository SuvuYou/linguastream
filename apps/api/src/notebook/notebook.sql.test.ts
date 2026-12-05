import { describe, expect, it } from "vitest";
import { notebookCounts, notebookPage } from "./notebook.sql";

const base = { userId: "0190f3c2-7d1a-7c00-8a00-000000000001", sort: "newest" as const, limit: 25, offset: 0 };
const flat = (sql: string) => sql.replace(/\s+/g, " ");

describe("notebook SQL grammar filters", () => {
  it("adds no grammar condition without grammar filters", () => {
    expect(flat(notebookPage(base).text)).not.toContain("dictionary_entries");
  });

  it("matches part of speech and gender on one dictionary entry, or on the AI entry of a word without one", () => {
    const query = notebookPage({ ...base, pos: "noun", gender: "f" });
    const sql = flat(query.text);
    expect(sql).toContain("EXISTS (SELECT 1 FROM dictionary_entries de WHERE de.language = w.language AND de.word_lower = lower(w.lemma) AND ( de.word = w.lemma");
    expect(sql).toContain("NOT EXISTS (SELECT 1 FROM dictionary_entries dc WHERE dc.language = w.language AND dc.word = w.lemma)");
    expect(sql).toContain("AND NOT (w.lemma ~ '^[[:lower:]]' AND de.pos = ANY($");
    expect(sql).toContain("AND de.pos = $");
    expect(sql).toContain("AND de.gender = $");
    expect(sql).toContain("NOT EXISTS (SELECT 1 FROM dictionary_entries dx WHERE dx.language = w.language");
    expect(sql).toContain("AND a.pos = $");
    expect(sql).toContain("AND a.gender = $");
    expect(query.values).toEqual(expect.arrayContaining(["noun", "f", ["noun", "name"]]));
    expect(sql).toContain("w.user_id = $1::uuid");
  });

  it("treats other as anything but the four main parts of speech", () => {
    const query = notebookPage({ ...base, pos: "other" });
    expect(flat(query.text)).toContain("(de.pos IS NULL OR de.pos <> ALL($");
    expect(query.values).toContainEqual(["noun", "verb", "adj", "adv"]);
  });

  it("checks verb flags on a verb entry and never on AI entries, which have none", () => {
    const query = notebookPage({ ...base, verb: "sein" });
    const sql = flat(query.text);
    expect(sql).toContain("de.pos = 'verb' AND $");
    expect(sql).toContain("= ANY(de.flags)");
    expect(sql).toContain("AND FALSE");
    expect(query.values).toContain("aux-sein");
  });

  it("applies the grammar filters to the status counts too", () => {
    expect(flat(notebookCounts({ userId: base.userId, pos: "verb", verb: "separable" }).text)).toContain(
      "FROM dictionary_entries de",
    );
  });
});
