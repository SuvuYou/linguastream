import { describe, expect, it } from "vitest";
import { CreateList, LIST_COLOURS, UpdateList, createListRoute, deleteListRoute, listListsRoute, updateListRoute } from "./lists.js";

describe("list contracts", () => {
  it("defines the routes", () => {
    expect([listListsRoute.method, listListsRoute.path]).toEqual(["GET", "/api/lists"]);
    expect([createListRoute.method, createListRoute.path]).toEqual(["POST", "/api/lists"]);
    expect([updateListRoute.method, updateListRoute.path]).toEqual(["PATCH", "/api/lists/:listId"]);
    expect([deleteListRoute.method, deleteListRoute.path]).toEqual(["DELETE", "/api/lists/:listId"]);
  });

  it("takes a trimmed name, a design colour and a symbol or one letter as icon", () => {
    expect(CreateList.parse({ name: "  Berlin  ", color: LIST_COLOURS[4] })).toEqual({ name: "Berlin", color: "#C4B5FD" });
    expect(CreateList.safeParse({ name: "Berlin", color: "#C4B5FD", icon: "✈" }).success).toBe(true);
    expect(CreateList.safeParse({ name: "Berlin", color: "#C4B5FD", icon: "Ä" }).success).toBe(true);
    expect(CreateList.safeParse({ name: "Berlin", color: "#C4B5FD", icon: "BE" }).success).toBe(false);
    expect(CreateList.safeParse({ name: "Berlin", color: "#000000" }).success).toBe(false);
    expect(CreateList.safeParse({ name: "   ", color: "#C4B5FD" }).success).toBe(false);
    expect(CreateList.safeParse({ name: "x".repeat(61), color: "#C4B5FD" }).success).toBe(false);
    expect(CreateList.safeParse({ name: "B", color: "#C4B5FD", description: "x".repeat(201) }).success).toBe(false);
  });

  it("changes at least one field", () => {
    expect(UpdateList.safeParse({}).success).toBe(false);
    expect(UpdateList.parse({ description: null })).toEqual({ description: null });
    expect(UpdateList.parse({ card_layout: null })).toEqual({ card_layout: null });
    expect(UpdateList.safeParse({ card_layout: [{ section: "clip", shown: false }] }).success).toBe(false);
  });
});
