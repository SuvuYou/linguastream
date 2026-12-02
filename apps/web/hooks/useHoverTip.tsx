"use client";

import type { Line } from "@linguastream/contracts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { wordRanges, type WordRange } from "@/lib/watch/words";

export const HOVER_DELAY_MS = 300;

interface Tip {
  word: string;
  text: string;
  rect: DOMRect;
}

type CaretDocument = Document & {
  caretRangeFromPoint?(x: number, y: number): Range | null;
};

function caretAt(x: number, y: number): { node: Node; offset: number } | null {
  const doc = document as CaretDocument;
  if (typeof doc.caretPositionFromPoint === "function") {
    const position = doc.caretPositionFromPoint(x, y);
    return position && { node: position.offsetNode, offset: position.offset };
  }
  const range = doc.caretRangeFromPoint?.(x, y);
  return range ? { node: range.startContainer, offset: range.startOffset } : null;
}

function textOffset(container: Element, node: Node, offset: number): number | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let before = 0;
  for (let current = walker.nextNode(); current; current = walker.nextNode()) {
    if (current === node) return before + offset;
    before += current.textContent?.length ?? 0;
  }
  return null;
}

function rangeOver(container: Element, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let before = 0;
  let started = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0;
    if (!started && start < before + length) {
      range.setStart(node, start - before);
      started = true;
    }
    if (started && end <= before + length) {
      range.setEnd(node, end - before);
      return range;
    }
    before += length;
  }
  return null;
}

const contains = (rect: DOMRect, x: number, y: number) =>
  x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

export function useHoverTip(
  lines: readonly Line[],
  translations: ReadonlyMap<string, string> | undefined,
  language: string,
) {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const byIndex = useMemo(() => new Map(lines.map((line) => [line.index, line])), [lines]);
  const ranges = useRef(new Map<number, WordRange[]>());

  useEffect(() => ranges.current.clear(), [lines]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const find = useCallback(
    (x: number, y: number): Tip | null => {
      const caret = caretAt(x, y);
      const container = caret?.node.parentElement?.closest<HTMLElement>("[data-line]");
      if (!caret || !container || !translations) return null;
      const line = byIndex.get(Number(container.dataset.line));
      const offset = line && textOffset(container, caret.node, caret.offset);
      if (!line || offset == null) return null;
      let words = ranges.current.get(line.index);
      if (!words) ranges.current.set(line.index, (words = wordRanges(line)));
      for (const at of [offset, offset - 1]) {
        const word = words.find((w) => w.lemma && w.start <= at && at < w.end);
        const text = word?.lemma && translations.get(word.lemma);
        const rect = word && text && rangeOver(container, word.start, word.end)?.getBoundingClientRect();
        if (word && text && rect && contains(rect, x, y)) return { word: word.text, text, rect };
      }
      return null;
    },
    [byIndex, translations],
  );

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setTip(null);
  }, []);

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const { clientX: x, clientY: y } = event;
      if (tip && contains(tip.rect, x, y)) return;
      if (tip) setTip(null);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setTip(find(x, y)), HOVER_DELAY_MS);
    },
    [find, tip],
  );

  const element =
    tip &&
    createPortal(
      <span
        role="tooltip"
        style={{ left: tip.rect.left, top: tip.rect.top - 6 }}
        className="pointer-events-none fixed z-50 max-w-[280px] -translate-y-full rounded-[10px] bg-raised-2 px-2.5 py-1.5 text-[13px] font-medium text-foreground shadow-tip"
      >
        <span lang={language}>{tip.word}</span> · {tip.text}
      </span>,
      document.body,
    );

  return { onPointerMove, onPointerLeave: hide, onScroll: hide, onPointerDown: hide, tip: element };
}
