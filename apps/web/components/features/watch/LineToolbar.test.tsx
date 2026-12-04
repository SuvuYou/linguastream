import { DEFAULT_PREFERENCES, type Line, type SavedLine } from "@linguastream/contracts";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import type { ReadingPause } from "@/hooks/useReadingPause";
import { useLineActions, type LineActions } from "@/hooks/useSavedLines";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import SubtitleLines from "./SubtitleLines";

const { toast } = vi.hoisted(() => {
  const toast = Object.assign(vi.fn(), { error: vi.fn() });
  return { toast };
});
vi.mock("sonner", () => ({ toast }));

const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";

const LINE: Line = {
  index: 3,
  start_ms: 1000,
  end_ms: 2000,
  text: "Wir fangen an.",
  translation: "We begin.",
  words: [],
};

const words = { statuses: undefined, selected: null, pausedForWord: false, onSelect: vi.fn(), onGesture: vi.fn(() => true) };

function renderLine(actions?: LineActions, reading?: ReadingPause) {
  return render(
    <SubtitleLines
      lines={[LINE]}
      clock={createPlaybackClock(1500)}
      language="de"
      translationLanguage="en"
      visibility={{ original: "show", translation: "show" }}
      words={words}
      wordTimed={false}
      colours={DEFAULT_PREFERENCES.word_colours}
      styles={DEFAULT_PREFERENCES.subtitle_style}
      actions={actions}
      reading={reading}
    />,
  );
}

const fakeActions = (saved = false): LineActions => ({
  isSaved: () => saved,
  onReplay: vi.fn(),
  onCopy: vi.fn(),
  onToggleSave: vi.fn(),
});

describe("line toolbar", () => {
  it("shows replay, copy and save over the original line", async () => {
    const user = userEvent.setup();
    const actions = fakeActions();
    renderLine(actions);
    const toolbar = screen.getByRole("toolbar", { name: "Line actions" });
    expect(toolbar.parentElement).toHaveClass("group-hover/line:opacity-100", "group-focus-within/line:opacity-100");
    expect(toolbar.closest(".group\\/line")?.querySelector('p[lang="de"]')).toHaveTextContent("Wir fangen an.");

    await user.click(screen.getByRole("button", { name: "Replay line" }));
    await user.click(screen.getByRole("button", { name: "Copy line" }));
    expect(screen.getByRole("button", { name: "Save line" })).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "Save line" }));
    expect(actions.onReplay).toHaveBeenCalledWith(LINE);
    expect(actions.onCopy).toHaveBeenCalledWith(LINE);
    expect(actions.onToggleSave).toHaveBeenCalledWith(LINE);
  });

  it("marks a saved line and shows nothing without actions", () => {
    const { unmount } = renderLine(fakeActions(true));
    expect(screen.getByRole("button", { name: "Save line" })).toHaveAttribute("aria-pressed", "true");
    unmount();
    renderLine();
    expect(screen.queryByRole("toolbar")).toBeNull();
  });
});

describe("reading pause area", () => {
  it("covers both lines and shows the chip while paused for reading", async () => {
    const user = userEvent.setup();
    const reading = { paused: false, onPointerEnter: vi.fn(), onPointerLeave: vi.fn() };
    const { container, rerender } = renderLine(undefined, reading);
    const area = container.querySelector("[data-subtitle-lines]") as HTMLElement;
    expect(area).toHaveClass("pointer-events-auto");
    expect(area.querySelector('p[lang="de"]')).toBeInTheDocument();
    expect(area.querySelector('p[lang="en"]')).toBeInTheDocument();
    await user.hover(area);
    expect(reading.onPointerEnter).toHaveBeenCalled();
    await user.unhover(area);
    expect(reading.onPointerLeave).toHaveBeenCalled();
    expect(screen.queryByText("Paused while you read")).toBeNull();
    rerender(
      <SubtitleLines
        lines={[LINE]}
        clock={createPlaybackClock(1500)}
        language="de"
        translationLanguage="en"
        visibility={{ original: "show", translation: "show" }}
        words={words}
        wordTimed={false}
        colours={DEFAULT_PREFERENCES.word_colours}
        styles={DEFAULT_PREFERENCES.subtitle_style}
        reading={{ ...reading, paused: true }}
      />,
    );
    expect(screen.getByText("Paused while you read")).toBeInTheDocument();
  });
});

describe("useLineActions", () => {
  let saved: SavedLine[];
  let fail: boolean;
  const calls: string[] = [];

  beforeEach(() => {
    saved = [];
    fail = false;
    calls.length = 0;
    toast.mockClear();
    toast.error.mockClear();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        calls.push(`${method} ${new URL(url, "http://x").pathname}`);
        if (method !== "GET" && fail) return new Response(JSON.stringify({ error: "No" }), { status: 500 });
        if (method === "POST") {
          const entry: SavedLine = {
            id: "0190f3c2-7d1a-7c00-8a00-0000000000aa",
            video_id: VIDEO,
            line_id: "0190f3c2-7d1a-7c00-8a00-0000000000bb",
            start_ms: LINE.start_ms,
            end_ms: LINE.end_ms,
            text: LINE.text,
            translation: LINE.translation,
            created_at: "2026-12-03T20:00:00.000Z",
          };
          saved = [entry];
          return new Response(JSON.stringify(entry), { status: 200 });
        }
        if (method === "DELETE") {
          saved = [];
          return new Response(JSON.stringify({ saved_line_id: "0190f3c2-7d1a-7c00-8a00-0000000000aa" }), { status: 200 });
        }
        return new Response(JSON.stringify({ lines: saved }), { status: 200 });
      }),
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it("replays from the line start", () => {
    const jump = vi.fn();
    const { result } = renderHook(() => useLineActions(VIDEO, true, jump), { wrapper: createWrapper() });
    result.current.onReplay(LINE);
    expect(jump).toHaveBeenCalledWith(1000);
  });

  it("copies the original line and says so", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const { result } = renderHook(() => useLineActions(VIDEO, true, vi.fn()), { wrapper: createWrapper() });
    result.current.onCopy(LINE);
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Line copied", { id: "line-copied" }));
    expect(writeText).toHaveBeenCalledWith("Wir fangen an.");

    writeText.mockRejectedValueOnce(new Error("denied"));
    result.current.onCopy(LINE);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Couldn't copy the line"));
  });

  it("saves and removes a line, matched by its start time", async () => {
    const { result } = renderHook(() => useLineActions(VIDEO, true, vi.fn()), { wrapper: createWrapper() });
    await waitFor(() => expect(calls).toContain(`GET /api/videos/${VIDEO}/saved-lines`));
    expect(result.current.isSaved(LINE)).toBe(false);

    act(() => result.current.onToggleSave(LINE));
    await waitFor(() => expect(result.current.isSaved(LINE)).toBe(true));
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Line saved", { id: "saved-line" }));
    expect(calls).toContain(`POST /api/videos/${VIDEO}/lines/3/save`);

    await waitFor(() => expect(calls.filter((c) => c.startsWith("GET")).length).toBeGreaterThan(1));
    act(() => result.current.onToggleSave(LINE));
    await waitFor(() => expect(result.current.isSaved(LINE)).toBe(false));
    expect(calls).toContain("DELETE /api/saved-lines/0190f3c2-7d1a-7c00-8a00-0000000000aa");
    await waitFor(() => expect(toast).toHaveBeenCalledWith("Line removed", { id: "saved-line" }));
  });

  it("puts the line back and says so when saving fails", async () => {
    fail = true;
    const { result } = renderHook(() => useLineActions(VIDEO, true, vi.fn()), { wrapper: createWrapper() });
    await waitFor(() => expect(calls).toContain(`GET /api/videos/${VIDEO}/saved-lines`));
    act(() => result.current.onToggleSave(LINE));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Couldn't save the line"));
    await waitFor(() => expect(result.current.isSaved(LINE)).toBe(false));
  });
});
