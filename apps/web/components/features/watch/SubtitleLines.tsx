"use client";

import type {
  Line,
  ReadAlongStyle,
  SubtitleStyle,
  SubtitleVisibility,
  TrackVisibility,
  WordColours,
} from "@linguastream/contracts";
import { Pause } from "lucide-react";
import { Fragment, useEffect, useMemo, useRef } from "react";
import type { ReadingPause } from "@/hooks/useReadingPause";
import type { LineActions } from "@/hooks/useSavedLines";
import { cn } from "@/lib/utils";
import { subtitleColour } from "@/lib/watch/colours";
import { activeIndex } from "@/lib/watch/lines";
import { subtitleStyle, wordInkVariables } from "@/lib/watch/subtitle-style";
import { useClockValue, type PlaybackClock } from "@/lib/watch/playback-clock";
import { currentWord, wordStarts } from "@/lib/watch/word-timing";
import { dimmed, FOCUS_FADE, spokenClass } from "@/lib/watch/read-along";
import { clickGesture, HOVER_DELAY_MS, isShiftEnter, type Gesture } from "@/lib/watch/gestures";
import GrammarLine from "./GrammarLine";
import LineToolbar from "./LineToolbar";
import WordHoverTip from "./WordHoverTip";
import {
  splitToken,
  statusOf,
  type WordStatuses,
  type WordTarget,
} from "@/lib/watch/words";

export interface SubtitleWordActions {
  statuses: WordStatuses | undefined;
  selected: WordTarget | null;
  pausedForWord: boolean;
  hoverOpens?: boolean;
  onSelect(target: WordTarget, element: HTMLElement): void;
  onGesture(gesture: Gesture, target: WordTarget, element: HTMLElement): boolean;
}

function SpokenText({ text, style }: { text: string; style: ReadAlongStyle }) {
  const { before, core, after } = splitToken(text);
  return (
    <>
      {before}
      <span data-spoken="" className={spokenClass(style, "subtitle")}>
        {core}
      </span>
      {after}
    </>
  );
}

function Fade({ style, dim, children }: { style: ReadAlongStyle; dim: boolean; children: React.ReactNode }) {
  if (style !== "focus") return children;
  return (
    <span data-dimmed={dim ? "" : undefined} className={cn(FOCUS_FADE, dim && "opacity-40")}>
      {children}
    </span>
  );
}

function SubtitleWords({
  line,
  words,
  spoken,
  readAlong,
  colours,
  tips,
  language,
}: {
  line: Line;
  words: SubtitleWordActions;
  spoken: number;
  readAlong: ReadAlongStyle;
  colours: WordColours;
  tips: ReadonlyMap<string, string> | undefined;
  language: string;
}) {
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  if (line.words.length === 0) return line.text;
  const last = line.words.length - 1;
  return line.words.map((word, n) => {
    const space = n < last ? " " : "";
    const lemma = word.lemma;
    const dim = dimmed(readAlong, spoken, n);
    if (!lemma)
      return (
        <Fragment key={word.i}>
          <Fade style={readAlong} dim={dim}>
            {n === spoken ? <SpokenText text={word.text} style={readAlong} /> : word.text}
          </Fade>
          {space}
        </Fragment>
      );
    const { before, core, after } = splitToken(word.text);
    const status = statusOf(words.statuses, lemma);
    const colour = subtitleColour(status, colours);
    const chip = colour !== undefined && colours.mode === "background";
    const selected =
      words.selected?.index === line.index &&
      (words.selected.i === word.i || words.selected.lemma === lemma);
    const target = { index: line.index, i: word.i, lemma };
    return (
      <Fragment key={word.i}>
        <Fade style={readAlong} dim={dim}>
        {before}
        <WordHoverTip word={core} text={tips?.get(lemma)} language={language} suppressed={selected || words.hoverOpens}>
        <button
          type="button"
          data-word=""
          data-spoken={n === spoken ? "" : undefined}
          aria-haspopup="dialog"
          aria-expanded={selected}
          onClick={(event) => words.onGesture(clickGesture(event), target, event.currentTarget)}
          onKeyDown={(event) => {
            if (!isShiftEnter(event)) return;
            event.preventDefault();
            words.onGesture("shift_click", target, event.currentTarget);
          }}
          onContextMenu={(event) => {
            if (words.onGesture("right_click", target, event.currentTarget)) event.preventDefault();
          }}
          onPointerEnter={(event) => {
            if (!words.hoverOpens || event.pointerType !== "mouse") return;
            const element = event.currentTarget;
            clearTimeout(hoverTimer.current);
            hoverTimer.current = setTimeout(() => words.onGesture("hover", target, element), HOVER_DELAY_MS);
          }}
          onPointerLeave={() => clearTimeout(hoverTimer.current)}
          className={cn(
            "pointer-events-auto cursor-pointer rounded-xs px-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none",
            !chip && "-mx-1",
            colour,
            !chip && !selected && "hover:bg-raised-2",
            n === spoken && spokenClass(readAlong, "subtitle"),
            selected && "bg-primary text-primary-foreground",
          )}
        >
          {core}
        </button>
        </WordHoverTip>
        {after}
        </Fade>
        {space}
      </Fragment>
    );
  });
}

function blurProps(visibility: TrackVisibility) {
  return visibility === "blur" ? { tabIndex: 0 } : {};
}

function blurClass(visibility: TrackVisibility) {
  return visibility === "blur"
    ? "group/sub pointer-events-auto cursor-default focus-visible:outline-2 focus-visible:outline-ring"
    : "";
}

function SubtitleText({
  visibility,
  children,
}: {
  visibility: TrackVisibility;
  children: React.ReactNode;
}) {
  if (visibility !== "blur") return children;
  return (
    <span
      data-blurred=""
      className="inline-block blur-[6px] transition-[filter] duration-150 group-hover/sub:blur-none group-focus-visible/sub:blur-none motion-reduce:transition-none"
    >
      {children}
    </span>
  );
}

export default function SubtitleLines({
  lines,
  clock,
  language,
  translationLanguage,
  visibility,
  words,
  wordTimed,
  readAlong = "underline",
  colours,
  styles,
  actions,
  reading,
  tips,
  placement = "overlay",
  videoId,
}: {
  lines: readonly Line[];
  clock: PlaybackClock;
  language: string;
  translationLanguage: string | null;
  visibility: SubtitleVisibility;
  words: SubtitleWordActions;
  wordTimed: boolean;
  readAlong?: ReadAlongStyle;
  colours: WordColours;
  styles: SubtitleStyle;
  actions?: LineActions;
  reading?: ReadingPause;
  tips?: ReadonlyMap<string, string>;
  placement?: "overlay" | "below";
  videoId?: string;
}) {
  const index = useClockValue(clock, (ms) => activeIndex(lines, ms));
  const breakdown = actions?.breakdown?.index ?? null;
  const line = (breakdown !== null ? lines.find((l) => l.index === breakdown) : undefined) ?? (index >= 0 ? lines[index] : undefined);
  const starts = useMemo(() => (line ? wordStarts(line) : []), [line]);
  const spoken = useClockValue(clock, (ms) => (wordTimed ? currentWord(starts, ms) : -1));
  if (!line) return null;
  const showOriginal = visibility.original !== "hide";
  const showTranslation =
    !!line.translation && visibility.translation !== "hide";
  if (!showOriginal && !showTranslation) return null;

  return (
    <div
      aria-live="off"
      data-placement={placement}
      className={cn(
        "pointer-events-none flex flex-col items-center gap-1.5 px-6 text-center @max-[600px]:px-3",
        placement === "overlay" ? "absolute inset-x-0 bottom-[6%]" : "relative justify-start py-2",
      )}
    >
      {(words.pausedForWord || reading?.paused) && (
        <span className="flex items-center gap-1.5 rounded-full bg-glass px-2.5 py-1 text-xs text-text-2 backdrop-blur-[16px]">
          <Pause className="size-3.5" aria-hidden="true" />
          Paused while you read
        </span>
      )}
      <div
        data-subtitle-lines=""
        onPointerEnter={reading?.onPointerEnter}
        onPointerLeave={reading?.onPointerLeave}
        className="pointer-events-auto flex max-w-full flex-col items-center gap-1.5"
      >
        {showOriginal && (
          <div className="group/line pointer-events-auto relative max-w-full">
            {breakdown === line.index && videoId ? (
              <div
                style={{ fontSize: subtitleStyle(styles.original).fontSize, fontFamily: subtitleStyle(styles.original).fontFamily }}
                className="leading-normal font-semibold"
              >
                <GrammarLine videoId={videoId} index={line.index} language={language} />
              </div>
            ) : (
            <p
              lang={language}
              {...blurProps(visibility.original)}
              style={{ ...subtitleStyle(styles.original), ...wordInkVariables(colours, styles.original) }}
              className={cn(
                "rounded-md px-4 py-1 leading-normal",
                blurClass(visibility.original),
              )}
            >
              <SubtitleText visibility={visibility.original}>
                <SubtitleWords line={line} words={words} spoken={spoken} readAlong={readAlong} colours={colours} tips={tips} language={language} />
              </SubtitleText>
            </p>
            )}
            {actions && <LineToolbar line={line} actions={actions} />}
          </div>
        )}
        {showTranslation && (
          <p
            lang={translationLanguage ?? undefined}
            {...blurProps(visibility.translation)}
            style={subtitleStyle(styles.translation)}
            className={cn(
              "rounded-md px-3 py-1",
              blurClass(visibility.translation),
            )}
          >
            <SubtitleText visibility={visibility.translation}>
              {line.translation}
            </SubtitleText>
          </p>
        )}
      </div>
    </div>
  );
}
