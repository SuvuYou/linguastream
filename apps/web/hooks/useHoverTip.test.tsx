import type { Line } from "@linguastream/contracts";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HOVER_DELAY_MS, useHoverTip } from "./useHoverTip";

const LINE: Line = {
  index: 7,
  start_ms: 0,
  end_ms: 2000,
  text: "Wir fangen am Hafen an.",
  translation: null,
  words: [
    { i: 0, text: "Wir", lemma: "wir", start_ms: 0 },
    { i: 1, text: "fangen", lemma: "anfangen", start_ms: 200 },
    { i: 2, text: "am", lemma: "an", start_ms: 500 },
    { i: 3, text: "Hafen", lemma: "Hafen", start_ms: 700 },
    { i: 4, text: "an.", lemma: "anfangen", start_ms: 1100 },
  ],
};

const TRANSLATIONS = new Map([
  ["Hafen", "harbour (where we meet)"],
  ["anfangen", "to start"],
]);

function Host() {
  const hover = useHoverTip([LINE], TRANSLATIONS, "de");
  return (
    <div data-testid="list" onPointerMove={hover.onPointerMove} onPointerLeave={hover.onPointerLeave} onScroll={hover.onScroll}>
      <span lang="de" data-line={LINE.index}>
        Wir fangen am <span className="text-unknown">Hafen</span> an.
      </span>
      {hover.tip}
    </div>
  );
}

const RECT = { left: 10, right: 60, top: 10, bottom: 30, width: 50, height: 20, x: 10, y: 10 } as DOMRect;

let caret: { node: Node; offset: number } | null = null;

beforeEach(() => {
  vi.useFakeTimers();
  (document as { caretPositionFromPoint?: unknown }).caretPositionFromPoint = () =>
    caret && { offsetNode: caret.node, offset: caret.offset };
  Range.prototype.getBoundingClientRect = () => RECT;
});

afterEach(() => {
  vi.useRealTimers();
  delete (document as { caretPositionFromPoint?: unknown }).caretPositionFromPoint;
  caret = null;
});

const move = (x = 20, y = 20) => fireEvent.pointerMove(screen.getByTestId("list"), { clientX: x, clientY: y, pointerType: "mouse" });

describe("useHoverTip", () => {
  it("shows your translation for the word under the pointer after a short pause", () => {
    render(<Host />);
    caret = { node: screen.getByText("Hafen").firstChild!, offset: 2 };

    move();
    expect(screen.queryByRole("tooltip")).toBeNull();
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));

    expect(screen.getByRole("tooltip")).toHaveTextContent("Hafen · harbour (where we meet)");
  });

  it("finds a word in plain text and the gloss for its lemma", () => {
    render(<Host />);
    const plain = screen.getByText(/Wir fangen am/).firstChild!;
    caret = { node: plain, offset: "Wir fan".length };

    move();
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));

    expect(screen.getByRole("tooltip")).toHaveTextContent("fangen · to start");
  });

  it("shows nothing for a word without a translation, or off the text", () => {
    render(<Host />);
    caret = { node: screen.getByText(/Wir fangen am/).firstChild!, offset: 1 };
    move();
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));
    expect(screen.queryByRole("tooltip")).toBeNull();

    caret = { node: screen.getByText("Hafen").firstChild!, offset: 2 };
    move(500, 500);
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("hides when the pointer leaves or the list scrolls, and ignores touch", () => {
    render(<Host />);
    caret = { node: screen.getByText("Hafen").firstChild!, offset: 2 };
    move();
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));
    fireEvent.pointerLeave(screen.getByTestId("list"));
    expect(screen.queryByRole("tooltip")).toBeNull();

    move();
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));
    fireEvent.scroll(screen.getByTestId("list"));
    expect(screen.queryByRole("tooltip")).toBeNull();

    fireEvent.pointerMove(screen.getByTestId("list"), { clientX: 20, clientY: 20, pointerType: "touch" });
    act(() => vi.advanceTimersByTime(HOVER_DELAY_MS));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
