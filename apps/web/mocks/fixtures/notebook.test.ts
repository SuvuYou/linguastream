import { NotebookPage } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { MOCK_NOTEBOOK_LISTS, mockDeleteNotebookWord, mockNotebook, resetMockNotebook } from "./notebook";

describe("notebook mocks", () => {
  it("match the contract and apply filters, sort, counts and pages", () => {
    const all = NotebookPage.parse(mockNotebook({}));
    expect([all.total, all.items.length, all.vocabulary_total]).toEqual([30, 25, 30]);
    expect(mockNotebook({ page: 1 }).items).toHaveLength(5);
    const learning = mockNotebook({ status: "learning" });
    expect(learning.items.every((w) => w.status === "learning")).toBe(true);
    expect(learning.counts.all).toBe(30);
    expect(mockNotebook({ list: MOCK_NOTEBOOK_LISTS[1]!.id }).items.every((w) => w.lists.some((l) => l.name === "Kitchen"))).toBe(true);
    expect(mockNotebook({ q: "hafen" }).items.map((w) => w.lemma)).toEqual(["Hafen", "Hafenchen", "Hafene"]);
    expect(mockNotebook({ sort: "frequent" }).items[0]!.lemma).toBe("anfangen");
    expect(mockNotebook({ from: "2026-11-30", to: "2026-11-30" }).items.map((w) => w.lemma)).toEqual(["unbedingt"]);
    expect(mockNotebook({ saved: "no" }).items.every((w) => w.latest === null)).toBe(true);
    expect(mockNotebook({ saved: "yes" }).total).toBe(20);
    expect(mockNotebook({ video: "0190f3c2-7d1a-7c00-8a00-000000000002" }).video?.title).toBe("Kochen mit Oma");
  });

  it("deletes a word", () => {
    resetMockNotebook();
    const [first] = mockNotebook({}).items;
    expect(mockDeleteNotebookWord(first!.word_id)).toMatchObject({ lemma: first!.lemma });
    expect(mockNotebook({}).vocabulary_total).toBe(29);
    expect(mockDeleteNotebookWord(first!.word_id)).toBeUndefined();
    resetMockNotebook();
  });
});
