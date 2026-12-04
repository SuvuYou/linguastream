import { WordList } from "@linguastream/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { MOCK_NOTEBOOK_LISTS } from "./notebook";
import { MockListError, mockCreateList, mockDeleteList, mockLists, mockUpdateList, resetMockLists } from "./lists";

describe("list mocks", () => {
  beforeEach(resetMockLists);

  it("match the contract and the notebook's lists", () => {
    const { lists } = mockLists();
    for (const list of lists) expect(WordList.parse(list)).toEqual(list);
    expect(lists.map((l) => l.id)).toEqual(MOCK_NOTEBOOK_LISTS.map((l) => l.id));
    expect(lists.some((l) => l.due === 0)).toBe(true);
  });

  it("create, rename and delete a list", () => {
    const made = mockCreateList({ name: " berlin ", color: "#C4B5FD" });
    expect(made).toMatchObject({ name: "berlin", icon: "B", description: null, words: 0 });
    expect(mockUpdateList(made.id, { name: "Berlin", icon: "★" })).toMatchObject({ name: "Berlin", icon: "★" });
    expect(mockDeleteList(made.id)).toEqual({ list_id: made.id });
    expect(mockLists().lists).toHaveLength(3);
    expect(mockDeleteList(made.id)).toBeUndefined();
    expect(mockUpdateList(made.id, { name: "x" })).toBeUndefined();
  });

  it("refuse a name the user already has", () => {
    expect(() => mockCreateList({ name: "kitchen", color: "#83BAE7" })).toThrow(MockListError);
    const [first] = mockLists().lists;
    expect(() => mockUpdateList(first!.id, { name: "KITCHEN" })).toThrow("You already have a list with this name");
    expect(mockUpdateList(first!.id, { name: "Hamburg Trip" })).toMatchObject({ name: "Hamburg Trip" });
  });
});
