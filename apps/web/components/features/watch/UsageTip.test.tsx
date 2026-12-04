import type { WordUsage } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import UsageTip from "./UsageTip";

let answer: WordUsage;
const calls: URL[] = [];

beforeEach(() => {
  calls.length = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      calls.push(new URL(String(input), "http://x"));
      return new Response(JSON.stringify(answer), { status: 200 });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

const SENSE = { entry_word: "Bock", entry_pos: "noun", sense_index: 1 };

function renderTip() {
  render(<UsageTip language="de" sense={SENSE} />, { wrapper: createWrapper() });
}

describe("UsageTip", () => {
  it("asks for the one sense and shows dictionary labels as chips", async () => {
    answer = { tip: { labels: ["colloquial", "Austrian"], note: null, source: "dictionary" }, reason: null };
    renderTip();
    const card = within(await screen.findByRole("complementary", { name: "Usage" }));
    expect(card.getByText("colloquial")).toBeInTheDocument();
    expect(card.getByText("Austrian")).toBeInTheDocument();
    expect(card.queryByText(/Written by AI/)).toBeNull();
    expect(calls[0]!.pathname).toBe("/api/dictionary/de/Bock/usage");
    expect(Object.fromEntries(calls[0]!.searchParams)).toEqual({ entry_word: "Bock", entry_pos: "noun", sense_index: "1" });
  });

  it("shows an AI note marked as written by AI", async () => {
    answer = { tip: { labels: [], note: "Casual; say Lust in formal writing.", source: "ai" }, reason: null };
    renderTip();
    const card = within(await screen.findByRole("complementary", { name: "Usage" }));
    expect(card.getByText(/Casual; say Lust in formal writing\./)).toBeInTheDocument();
    expect(card.getByText("Written by AI.")).toBeInTheDocument();
  });

  it.each([
    ["no tip", { tip: null, reason: null }],
    ["the daily limit", { tip: null, reason: "limit" }],
    ["an AI failure", { tip: null, reason: "unavailable" }],
  ] as const)("shows nothing for %s", async (_, body) => {
    answer = body as WordUsage;
    renderTip();
    await waitFor(() => expect(calls).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole("complementary", { name: "Usage" })).toBeNull();
  });
});
