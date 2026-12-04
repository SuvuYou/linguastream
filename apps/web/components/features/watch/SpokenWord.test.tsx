import { DEFAULT_PREFERENCES, type Line, type VideoDetail } from "@linguastream/contracts";
import { act, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import SubtitleLines from "./SubtitleLines";
import TranscriptPanel from "./TranscriptPanel";

const LINES: Line[] = [
  {
    index: 0,
    start_ms: 1000,
    end_ms: 2000,
    text: "Wir fangen an.",
    translation: "We begin.",
    words: [
      { i: 0, text: "Wir", lemma: "wir", start_ms: 1000 },
      { i: 1, text: "fangen", lemma: "anfangen", start_ms: 1300 },
      { i: 2, text: "an.", lemma: "anfangen", start_ms: 1700 },
    ],
  },
  {
    index: 1,
    start_ms: 3000,
    end_ms: 4000,
    text: "Alles klar",
    translation: null,
    words: [
      { i: 3, text: "Alles", lemma: "alles", start_ms: 3000 },
      { i: 4, text: "klar", lemma: "klar", start_ms: 3000 },
    ],
  },
];

const VIDEO = {
  id: "0190f3c2-7d1a-7c00-8a00-000000000001",
  youtube_video_id: "abc",
  title: "Test",
  channel_name: null,
  duration_ms: 10_000,
  language: "de",
  track: { id: "t1", language: "de", is_auto_captions: true, status: "ready", line_count: 2 },
  translation_language: "en",
  translation: null,
} as VideoDetail;

const SHOWN = { original: "show", translation: "show" } as const;
const COLOURS = DEFAULT_PREFERENCES.word_colours;
const STYLES = DEFAULT_PREFERENCES.subtitle_style;

const words = { statuses: undefined, selected: null, pausedForWord: false, onSelect: vi.fn(), onGesture: vi.fn(() => true) };

const spokenIn = (root: ParentNode) => [...root.querySelectorAll("[data-spoken]")].map((el) => el.textContent);

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("current spoken word", () => {
  it("follows the clock in the video subtitles", () => {
    const clock = createPlaybackClock(1100);
    const { container } = render(
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed colours={COLOURS} styles={STYLES} />,
    );
    expect(spokenIn(container)).toEqual(["Wir"]);
    act(() => clock.set(1750));
    expect(spokenIn(container)).toEqual(["an"]);
    act(() => clock.set(1990));
    expect(spokenIn(container)).toEqual(["an"]);
    act(() => clock.set(2500));
    expect(spokenIn(container)).toEqual([]);
  });

  it("estimates words that share a start in the subtitles", () => {
    const clock = createPlaybackClock(3000);
    const { container } = render(
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed colours={COLOURS} styles={STYLES} />,
    );
    expect(spokenIn(container)).toEqual(["Alles"]);
    act(() => clock.set(3700));
    expect(spokenIn(container)).toEqual(["klar"]);
  });

  it("marks the word only in the transcript's current line, and not after the line has ended", () => {
    const clock = createPlaybackClock(1400);
    render(
      <TooltipProvider>
        <TranscriptPanel
          video={VIDEO}
          lines={LINES}
          state="ready"
          clock={clock}
          followKey={0}
          visibility={SHOWN}
          statuses={undefined}
          colours={COLOURS}
          markSpoken
          onSeek={vi.fn()}
        />
      </TooltipProvider>,
    );
    const list = screen.getByRole("button", { name: /Wir fangen an/ }).parentElement!.parentElement!;
    expect(spokenIn(list)).toEqual(["fangen"]);
    act(() => clock.set(2500));
    expect(spokenIn(list)).toEqual([]);
    act(() => clock.set(3800));
    expect(spokenIn(list)).toEqual(["klar"]);
  });

  it("marks nothing on a video with hand-made captions", () => {
    const clock = createPlaybackClock(1400);
    const { container } = render(
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed={false} colours={COLOURS} styles={STYLES} />,
    );
    expect(spokenIn(container)).toEqual([]);
    render(
      <TooltipProvider>
        <TranscriptPanel
          video={VIDEO}
          lines={LINES}
          state="ready"
          clock={clock}
          followKey={0}
          visibility={SHOWN}
          statuses={undefined}
          colours={COLOURS}
          markSpoken={false}
          onSeek={vi.fn()}
        />
      </TooltipProvider>,
    );
    expect(spokenIn(document.body)).toEqual([]);
  });

  it("keeps the mark on a blurred subtitle's word", () => {
    const clock = createPlaybackClock(1100);
    const { container } = render(
      <SubtitleLines
        lines={LINES}
        clock={clock}
        language="de"
        translationLanguage="en"
        visibility={{ original: "blur", translation: "hide" }}
        words={words}
        wordTimed
        colours={COLOURS}
        styles={STYLES}
      />,
    );
    expect(container.querySelector("[data-blurred] [data-spoken]")).toHaveTextContent("Wir");
  });

  it("draws the spoken word in the chosen read-along style", () => {
    const clock = createPlaybackClock(1400);
    const statuses = new Map([["anfangen", "unknown" as const]]);
    const props = { lines: LINES, clock, language: "de", translationLanguage: "en", visibility: SHOWN, wordTimed: true, colours: COLOURS, styles: STYLES };
    const { rerender } = render(<SubtitleLines {...props} words={{ ...words, statuses }} />);
    const fangen = () => screen.getByRole("button", { name: "fangen" });
    expect(fangen()).toHaveClass("underline", "bg-unknown");

    rerender(<SubtitleLines {...props} words={{ ...words, statuses }} readAlong="highlighter" />);
    expect(fangen()).toHaveClass("bg-(color:--spoken)/25", "text-inherit");
    expect(fangen()).not.toHaveClass("bg-unknown", "underline");

    rerender(<SubtitleLines {...props} words={{ ...words, statuses }} readAlong="fill" />);
    expect(fangen()).toHaveClass("text-(color:--spoken)", "bg-transparent");
    expect(fangen()).not.toHaveClass("text-unknown-ink");

    rerender(<SubtitleLines {...props} words={{ ...words, statuses, selected: { index: 0, i: 1, lemma: "anfangen" } }} readAlong="fill" />);
    expect(fangen()).toHaveClass("bg-primary", "text-primary-foreground");
  });

  it("dims the other words of the line in focus style, once a word is spoken", () => {
    const clock = createPlaybackClock(900);
    const { container } = render(
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed readAlong="focus" colours={COLOURS} styles={STYLES} />,
    );
    const dimmedIn = () => [...container.querySelectorAll("[data-dimmed]")].map((el) => el.textContent);
    act(() => clock.set(1000));
    expect(dimmedIn()).toEqual(["fangen", "an."]);
    expect(spokenIn(container)).toEqual(["Wir"]);
    act(() => clock.set(1750));
    expect(dimmedIn()).toEqual(["Wir", "fangen"]);
    expect(container.querySelector("[data-spoken]")).not.toHaveClass("underline");
  });

  it("uses the same style in the transcript's current line", () => {
    const clock = createPlaybackClock(1400);
    render(
      <TooltipProvider>
        <TranscriptPanel
          video={VIDEO}
          lines={LINES}
          state="ready"
          clock={clock}
          followKey={0}
          visibility={SHOWN}
          statuses={undefined}
          colours={COLOURS}
          markSpoken
          readAlong="focus"
          onSeek={vi.fn()}
        />
      </TooltipProvider>,
    );
    const current = screen.getByRole("button", { name: /Wir fangen an/ });
    expect(current.querySelector("[data-spoken]")).toHaveTextContent("fangen");
    expect([...current.querySelectorAll("[data-dimmed]")].map((el) => el.textContent)).toEqual(["Wir", "an", "."]);
    const next = screen.getByRole("button", { name: /Alles klar/ });
    expect(next.querySelector("[data-dimmed]")).toBeNull();
  });

});

describe("word colours on the video and in the transcript", () => {
  const statuses = new Map([
    ["wir", "known" as const],
    ["anfangen", "unknown" as const],
  ]);

  it("colours only the statuses that are on, as a background or as text", () => {
    const clock = createPlaybackClock(1100);
    const known = { ...COLOURS, known: { on: true, swatch: "mint" as const } };
    const { rerender } = render(
      <SubtitleLines
        lines={LINES}
        clock={clock}
        language="de"
        translationLanguage="en"
        visibility={SHOWN}
        words={{ ...words, statuses }}
        wordTimed={false}
        colours={COLOURS}
        styles={STYLES}
      />,
    );
    expect(screen.getByRole("button", { name: "Wir" })).not.toHaveClass("bg-known");
    expect(screen.getByRole("button", { name: "fangen" })).toHaveClass("bg-unknown", "text-unknown-ink");

    rerender(
      <SubtitleLines
        lines={LINES}
        clock={clock}
        language="de"
        translationLanguage="en"
        visibility={SHOWN}
        words={{ ...words, statuses }}
        wordTimed={false}
        colours={{ ...known, mode: "text" }}
        styles={STYLES}
      />,
    );
    expect(screen.getByRole("button", { name: "Wir" })).toHaveClass("text-known-text");
    expect(screen.getByRole("button", { name: "fangen" })).toHaveClass("text-unknown-text");
    expect(screen.getByRole("button", { name: "fangen" })).not.toHaveClass("bg-unknown");
  });

  it("draws each line with its stored style", () => {
    const clock = createPlaybackClock(1100);
    const styles = {
      original: { ...STYLES.original, size: 40, font: "lexend" as const, colour: "butter" as const, outline: "outline" as const },
      translation: { ...STYLES.translation, background_opacity: 0 },
    };
    const { container } = render(
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed colours={COLOURS} styles={styles} />,
    );
    const original = container.querySelector('p[lang="de"]') as HTMLElement;
    const translation = container.querySelector('p[lang="en"]') as HTMLElement;
    expect(original.style.fontFamily).toContain("--font-lexend");
    expect(original.style.color).toBe("rgb(255, 224, 138)");
    expect(original.style.fontWeight).toBe("600");
    expect(translation.style.backgroundColor).toBe("rgba(8, 8, 10, 0)");
    expect(translation.style.fontWeight).toBe("400");
  });

  it("sizes the transcript text by the transcript size", () => {
    const panel = (textSize?: "s" | "m" | "l") => (
      <TooltipProvider>
        <TranscriptPanel
          video={VIDEO}
          lines={LINES}
          state="ready"
          clock={createPlaybackClock(0)}
          followKey={0}
          visibility={SHOWN}
          statuses={undefined}
          colours={COLOURS}
          markSpoken={false}
          textSize={textSize}
          onSeek={vi.fn()}
        />
      </TooltipProvider>
    );
    const { container, rerender } = render(panel());
    const list = () => container.querySelector("[data-text-size]") as HTMLElement;
    expect(list().dataset.textSize).toBe("m");
    expect(list().style.getPropertyValue("--transcript-text")).toBe("13px");
    rerender(panel("l"));
    expect(list().style.getPropertyValue("--transcript-text")).toBe("15px");
    expect(list().style.getPropertyValue("--transcript-translation")).toBe("13px");
    rerender(panel("s"));
    expect(list().style.getPropertyValue("--transcript-text")).toBe("12px");
    expect(screen.getByText("We begin.").closest("span[lang]")).toHaveClass("text-[length:var(--transcript-translation,11.5px)]");
  });

  it("uses text colour in the transcript for the statuses that are on", () => {
    const clock = createPlaybackClock(0);
    render(
      <TooltipProvider>
        <TranscriptPanel
          video={VIDEO}
          lines={LINES}
          state="ready"
          clock={clock}
          followKey={0}
          visibility={SHOWN}
          statuses={statuses}
          colours={{ ...COLOURS, unknown: { on: false, swatch: "coral" }, known: { on: true, swatch: "lime" } }}
          markSpoken
          onSeek={vi.fn()}
        />
      </TooltipProvider>,
    );
    expect(screen.getByText("Wir")).toHaveClass("text-known-text");
    expect(screen.queryByText("fangen")).toBeNull();
  });
});
