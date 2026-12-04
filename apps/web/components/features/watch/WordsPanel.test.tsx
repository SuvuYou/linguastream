import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES, type PackWord, type WordStatus } from "@linguastream/contracts";
import WordsPanel from "./WordsPanel";

const word = (lemma: string, count: number, rank: number | null, status: WordStatus, gloss: string | null = null): PackWord => ({
  lemma,
  count,
  rank,
  status,
  gloss,
  pos: null,
  gender: null,
  plural: null,
  flags: [],
  gloss_language: gloss ? "en" : null,
  source: null,
  parts: [],
  own_translation: null,
});

const WORDS = [
  word("der", 40, 1, "known"),
  word("Hamburg", 3, null, "ignored"),
  word("Hafen", 5, 1730, "learning", "harbour"),
  word("Fischmarkt", 2, null, "unknown", "fish market"),
  word("Wecker", 1, 3870, "unknown", "alarm clock"),
];

function renderPanel(onOpen = vi.fn()) {
  render(
    <WordsPanel
      tabs={<span />}
      words={WORDS}
      language="de"
      colours={DEFAULT_PREFERENCES.word_colours}
      onOpen={onOpen}
    />,
  );
  return onOpen;
}

describe("WordsPanel", () => {
  it("shows the known share of word uses and the distinct words per status", () => {
    renderPanel();
    const coverage = within(screen.getByRole("region", { name: "Coverage" }));
    expect(coverage.getByText("84%")).toBeInTheDocument();
    expect(coverage.getByText(/^Known/).textContent).toBe("Known 2");
    expect(coverage.getByText(/^Learning/).textContent).toBe("Learning 1");
    expect(coverage.getByText(/^Unknown/).textContent).toBe("Unknown 2");
  });

  it("suggests unknown common words with their counts, opens them and drops them once their status changes", async () => {
    const onOpen = vi.fn();
    const props = { tabs: <span />, language: "de", colours: DEFAULT_PREFERENCES.word_colours, onOpen };
    const words = [...WORDS, word("anfangen", 4, 312, "unknown")];
    const { rerender } = render(<WordsPanel {...props} words={words} />);
    const suggested = within(screen.getByRole("region", { name: "Suggested words" }));
    expect(suggested.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual([
      "anfangen, used 4 times",
      "Wecker, used once",
    ]);
    expect(suggested.getByRole("button", { name: "anfangen, used 4 times" })).toHaveTextContent("anfangen×4");
    await userEvent.setup().click(suggested.getByRole("button", { name: "anfangen, used 4 times" }));
    expect(onOpen).toHaveBeenCalledWith("anfangen", expect.any(HTMLElement));

    rerender(<WordsPanel {...props} words={words.map((w) => (w.lemma === "Wecker" ? { ...w, status: "learning" as const } : w))} />);
    expect(within(screen.getByRole("region", { name: "Suggested words" })).getAllByRole("button")).toHaveLength(1);

    rerender(<WordsPanel {...props} words={words.filter((w) => w.status !== "unknown")} />);
    expect(screen.queryByRole("region", { name: "Suggested words" })).toBeNull();
  });

  it("has a collapsible band per rank range, all closed at first", async () => {
    renderPanel();
    const user = userEvent.setup();
    const headers = screen.getAllByRole("button", { expanded: false });
    expect(headers.map((b) => b.textContent)).toEqual([
      "Rank 1 – 500",
      "Rank 1\u202f501 – 2\u202f000",
      "Rank 3\u202f501 – 4\u202f000",
      "Not in the frequency list",
    ]);
    expect(screen.queryByRole("button", { name: "der" })).toBeNull();
    await user.click(headers[0]!);
    expect(headers[0]).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "der" })).toBeInTheDocument();
  });

  it("groups a band's words by how often the video uses them and opens a word", async () => {
    const onOpen = renderPanel();
    await userEvent.setup().click(screen.getByRole("button", { name: "Not in the frequency list" }));
    const unranked = within(screen.getByRole("region", { name: "Not in the frequency list" }));
    expect(unranked.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
      "Used 3–9 times",
      "Used 1–2 times",
    ]);
    const chip = unranked.getByRole("button", { name: "Fischmarkt" });
    await userEvent.setup().click(chip);
    expect(onOpen).toHaveBeenCalledWith("Fischmarkt", chip);
  });
});
