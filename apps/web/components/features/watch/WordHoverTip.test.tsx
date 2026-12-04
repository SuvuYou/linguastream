import { DEFAULT_PREFERENCES, type Line, type PackWord } from "@linguastream/contracts";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import SubtitleLines from "./SubtitleLines";
import WordsPanel from "./WordsPanel";

const LINE: Line = {
  index: 0,
  start_ms: 0,
  end_ms: 5000,
  text: "Wir fangen am Hafen an.",
  translation: null,
  words: [
    { i: 0, text: "Wir", lemma: "wir", start_ms: 0 },
    { i: 1, text: "fangen", lemma: "anfangen", start_ms: 100 },
    { i: 2, text: "am", lemma: "an", start_ms: 200 },
    { i: 3, text: "Hafen", lemma: "Hafen", start_ms: 300 },
    { i: 4, text: "an.", lemma: "anfangen", start_ms: 400 },
  ],
};

const TIPS = new Map([
  ["anfangen", "to start"],
  ["Hafen", "harbour"],
]);

const actions = (selected: { index: number; i: number; lemma: string } | null = null) => ({
  statuses: undefined,
  selected,
  pausedForWord: false,
  onSelect: vi.fn(),
  onGesture: vi.fn(() => true),
});

function renderSubtitles(tips: ReadonlyMap<string, string> | undefined, selected = actions()) {
  render(
    <TooltipProvider>
      <SubtitleLines
        lines={[LINE]}
        clock={createPlaybackClock(100)}
        language="de"
        translationLanguage="en"
        visibility={{ original: "show", translation: "show" }}
        words={selected}
        wordTimed={false}
        colours={DEFAULT_PREFERENCES.word_colours}
        styles={DEFAULT_PREFERENCES.subtitle_style}
        tips={tips}
      />
    </TooltipProvider>,
  );
}

const subtitleWord = (name: string) => screen.getAllByRole("button", { name }).find((el) => el.hasAttribute("data-word"))!;

describe("translation on hover", () => {
  it("shows the word and its translation over a subtitle word", async () => {
    const user = userEvent.setup();
    renderSubtitles(TIPS);
    await user.hover(subtitleWord("Hafen"));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Hafen · harbour");
    await user.unhover(subtitleWord("Hafen"));
    await user.hover(subtitleWord("Wir"));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("shows nothing when the setting is off", async () => {
    const user = userEvent.setup();
    renderSubtitles(undefined);
    await user.hover(subtitleWord("Hafen"));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("stays closed over the selected word", async () => {
    const user = userEvent.setup();
    renderSubtitles(TIPS, actions({ index: 0, i: 3, lemma: "Hafen" }));
    await user.hover(subtitleWord("Hafen"));
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("shows the translation on a Words tab chip", async () => {
    const user = userEvent.setup();
    const word: PackWord = {
      lemma: "Hafen",
      count: 3,
      rank: 1730,
      status: "unknown",
      gloss: "harbour",
      pos: "noun",
      gender: "m",
      plural: null,
      flags: [],
      gloss_language: "en",
      source: null,
      parts: [],
      own_translation: null,
    };
    render(
      <TooltipProvider>
        <WordsPanel tabs={<span />} words={[word]} language="de" colours={DEFAULT_PREFERENCES.word_colours} tips={TIPS} onOpen={vi.fn()} />
      </TooltipProvider>,
    );
    await user.click(screen.getByRole("button", { name: /^Rank 1\u202f501/ }));
    await user.hover(screen.getByRole("button", { name: "Hafen" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Hafen · harbour");
  });
});
