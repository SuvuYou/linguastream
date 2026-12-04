import { describe, expect, it, vi } from "vitest";
import Deck from "./[deckId]/page";
import Decks from "./page";

const redirect = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ redirect }));

describe("old deck pages", () => {
  it("send the user to Lists", () => {
    Decks();
    Deck();
    expect(redirect.mock.calls).toEqual([["/dashboard/lists"], ["/dashboard/lists"]]);
  });
});
