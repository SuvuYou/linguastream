import type { Line, VideoDetail } from "@linguastream/contracts";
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

const words = { statuses: undefined, selected: null, pausedForWord: false, onSelect: vi.fn(), onCycle: vi.fn() };

const spokenIn = (root: ParentNode) => [...root.querySelectorAll("[data-spoken]")].map((el) => el.textContent);

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("current spoken word", () => {
  it("follows the clock in the video subtitles", () => {
    const clock = createPlaybackClock(1100);
    const { container } = render(
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed />,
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
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed />,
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
      <SubtitleLines lines={LINES} clock={clock} language="de" translationLanguage="en" visibility={SHOWN} words={words} wordTimed={false} />,
    );
    expect(spokenIn(container)).toEqual([]);
    render(
      <TooltipProvider>
        <TranscriptPanel
          video={{ ...VIDEO, track: { ...VIDEO.track!, is_auto_captions: false } }}
          lines={LINES}
          state="ready"
          clock={clock}
          followKey={0}
          visibility={SHOWN}
          statuses={undefined}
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
      />,
    );
    expect(container.querySelector("[data-blurred] [data-spoken]")).toHaveTextContent("Wir");
  });
});
