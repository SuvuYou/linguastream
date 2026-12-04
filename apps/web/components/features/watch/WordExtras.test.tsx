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

  it("says when no construction is known, and fetches nothing until active", async () => {
    respond = () => json({ entries: [] });
    const { rerender } = render(<EtymologyTab language="de" lemma="Haus" active={false} />, { wrapper: createWrapper() });
    expect(fetch).not.toHaveBeenCalled();
    rerender(<EtymologyTab language="de" lemma="Haus" active />);
    expect(await screen.findByText("No word construction known")).toBeInTheDocument();
    expect(screen.getByText("Haus")).toHaveAttribute("lang", "de");
  });

  it("shows the parts with their meanings joined into the word, one block per entry", async () => {
    const parts = [
      { word: "Kind", kind: "word", pos: "noun", gloss: "child" },
      { word: "-er-", kind: "interfix", pos: null, gloss: null },
      { word: "Garten", kind: "word", pos: null, gloss: "garden" },
    ];
    respond = () =>
      json({
        entries: [
          { word: "Kindergarten", pos: "noun", gloss: "kindergarten", source: "wiktionary", parts },
          { word: "anfangen", pos: "verb", gloss: null, source: "split", parts: [parts[0], parts[2]] },
        ],
      });
    render(<EtymologyTab language="de" lemma="Kindergarten" active />, { wrapper: createWrapper() });
    const built = await screen.findByRole("group", { name: "Kind + -er- + Garten = Kindergarten" });
    expect(built).toHaveTextContent("nounKindchild+interfix-er-+wordGartengarden=nounKindergartenkindergarten");
    expect(screen.getAllByRole("region", { name: "Word construction" })[1]).toHaveTextContent("Word construction · anfangen verb");
    expect(screen.getByText("By its separable prefix")).toBeInTheDocument();
    expect(screen.getByText("Source: Wiktionary (CC BY-SA)")).toBeInTheDocument();
  });

  it("shows entries that share word and part of speech side by side", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const part = (word: string) => ({ word, kind: "word", pos: null, gloss: null });
    respond = () =>
      json({
        entries: [
          { word: "Ton", pos: "noun", gloss: "clay", source: "wiktionary", parts: [part("To"), part("n")] },
          { word: "Ton", pos: "noun", gloss: "sound", source: "wiktionary", parts: [part("T"), part("on")] },
        ],
      });
    render(<EtymologyTab language="de" lemma="Ton" active />, { wrapper: createWrapper() });
    expect(await screen.findAllByRole("region", { name: "Word construction" })).toHaveLength(2);
    expect(errors.mock.calls.flat().join(" ")).not.toContain("same key");
    errors.mockRestore();
  });

  it("offers Retry when loading fails", async () => {
    respond = () => json({ error: "boom" }, 500);
    const user = userEvent.setup();
    render(<EtymologyTab language="de" lemma="Hund" active />, { wrapper: createWrapper() });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    respond = () => json({ entries: [] });
    await user.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No word construction known")).toBeInTheDocument();
  });
});
