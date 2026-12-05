import { DEFAULT_CARD_LAYOUT } from "@linguastream/contracts";
import { Prisma } from "@linguastream/db";
import { describe, expect, it, vi } from "vitest";
import type { ListsRepository } from "./lists.repository";
import { ListsService } from "./lists.service";

const ROW = {
  id: "0190f3c2-7d1a-7c00-8a00-000000000001",
  name: "Küche",
  description: null,
  icon: "K",
  color: "#83BAE7",
  cardLayout: null as unknown,
  createdAt: new Date("2026-12-05T12:00:00Z"),
  _count: { words: 3 },
};

function setup(stored: unknown = null) {
  const lists = {
    find: vi.fn(async () => ROW),
    nameTaken: vi.fn(async () => false),
    update: vi.fn(async () => ({ ...ROW, cardLayout: stored })),
    due: vi.fn(async () => new Map<string, number>()),
  };
  return { service: new ListsService(lists as unknown as ListsRepository, () => new Date()), lists };
}

describe("ListsService card layout", () => {
  it("stores a layout, clears it with null, and leaves it alone when not changed", async () => {
    const { service, lists } = setup(DEFAULT_CARD_LAYOUT);
    expect((await service.update("u1", ROW.id, { card_layout: DEFAULT_CARD_LAYOUT })).card_layout).toEqual(DEFAULT_CARD_LAYOUT);
    expect(lists.update).toHaveBeenLastCalledWith(ROW.id, { cardLayout: DEFAULT_CARD_LAYOUT });
    await service.update("u1", ROW.id, { card_layout: null });
    expect(lists.update).toHaveBeenLastCalledWith(ROW.id, { cardLayout: Prisma.DbNull });
    await service.update("u1", ROW.id, { name: "Kochen" });
    expect(lists.update).toHaveBeenLastCalledWith(ROW.id, { name: "Kochen" });
  });

  it("reads a broken stored layout as no layout", async () => {
    const { service } = setup([{ section: "clip" }]);
    expect((await service.update("u1", ROW.id, { name: "Kochen" })).card_layout).toBeNull();
  });
});
