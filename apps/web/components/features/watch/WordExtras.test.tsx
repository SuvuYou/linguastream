import type { EntryRelations } from "@linguastream/contracts";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { EtymologyTab, GROUP_PREVIEW, RelationsTab } from "./WordExtras";

const term = (word: string) => ({ word, tags: [], note: null });
const relations = (word: string, pos: string, related: string[]): EntryRelations => ({
  word,
  pos,
  phrases: [],
  related: related.map(term),
  synonyms: [],
  antonyms: [],
});

let respond: (path: string) => Response;

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => respond(new URL(String(input), "http://x").pathname)),
  );
});

afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("word details extras", () => {
  it("shows a heading per entry and the first chips of a long group with Show all", async () => {
    const many = Array.from({ length: GROUP_PREVIEW + 6 }, (_, i) => `Hund${i}`);
    respond = () => json({ entries: [relations("Hund", "noun", many), relations("hund", "verb", ["hunden"])] });
    const user = userEvent.setup();
    render(<RelationsTab language="de" lemma="Hund" active />, { wrapper: createWrapper() });

    expect(await screen.findByRole("heading", { name: "Hund · noun" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "hund · verb" })).toBeInTheDocument();
    const [first] = screen.getAllByRole("region", { name: "Related words" });
    expect(within(first!).getAllByRole("button", { name: /^Search your library/ })).toHaveLength(GROUP_PREVIEW);
    await user.click(within(first!).getByRole("button", { name: `Show all ${GROUP_PREVIEW + 6}` }));
    expect(within(first!).getAllByRole("button", { name: /^Search your library/ })).toHaveLength(GROUP_PREVIEW + 6);
  });

  it("says when the dictionary has nothing, and fetches nothing until active", async () => {
    respond = () => json({ entries: [{ word: "Hund", pos: "noun", etymology: null }] });
    const { rerender } = render(<EtymologyTab language="de" lemma="Hund" active={false} />, { wrapper: createWrapper() });
    expect(fetch).not.toHaveBeenCalled();
    rerender(<EtymologyTab language="de" lemma="Hund" active />);
    expect(await screen.findByText("Nothing in the dictionary for this word.")).toBeInTheDocument();
    expect(screen.getByText("Source: Wiktionary (CC BY-SA)")).toBeInTheDocument();
  });

  it("offers Retry when loading fails", async () => {
    respond = () => json({ error: "boom" }, 500);
    const user = userEvent.setup();
    render(<EtymologyTab language="de" lemma="Hund" active />, { wrapper: createWrapper() });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    respond = () => json({ entries: [{ word: "Hund", pos: "noun", etymology: "Line one.\nLine two." }] });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Line two.")).toBeInTheDocument();
    expect(screen.getByText("Line one.").tagName).toBe("P");
  });
});
