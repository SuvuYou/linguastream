"use client";

import type { Line, SubtitleStyle, SubtitleVisibility, WordColours } from "@linguastream/contracts";
import type { RefObject } from "react";
import type { ReadingPause } from "@/hooks/useReadingPause";
import type { LineActions } from "@/hooks/useSavedLines";
import type { PlayerStatus } from "@/hooks/useVideoPlayer";
import type { PlaybackClock } from "@/lib/watch/playback-clock";
import SubtitleLines, { type SubtitleWordActions } from "./SubtitleLines";

export default function VideoStage({
  hostRef,
  status,
  lines,
  clock,
  language,
  translationLanguage,
  visibility,
  words,
  wordTimed,
  colours,
  subtitleStyle,
  lineActions,
  reading,
  onToggle,
}: {
  hostRef: RefObject<HTMLDivElement | null>;
  status: PlayerStatus;
  lines: readonly Line[];
  clock: PlaybackClock;
  language: string;
  translationLanguage: string | null;
  visibility: SubtitleVisibility;
  words: SubtitleWordActions;
  wordTimed: boolean;
  colours: WordColours;
  subtitleStyle: SubtitleStyle;
  lineActions?: LineActions;
  reading?: ReadingPause;
  onToggle(): void;
}) {
  return (
    <div className="@container relative mx-auto aspect-video w-full max-w-[calc((100dvh-11rem)*16/9)] overflow-hidden rounded-3xl bg-inset @max-[600px]:max-w-none @max-[600px]:rounded-none">
      <div
        ref={hostRef}
        onClick={onToggle}
        className="absolute inset-0 [&_iframe]:pointer-events-none [&_iframe]:size-full"
      />
      {status === "loading" && (
        <div
          className="absolute inset-0 animate-pulse bg-raised"
          aria-hidden="true"
        />
      )}
      {status === "error" && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-text-2"
        >
          This video can&apos;t play here. The transcript still works.
        </div>
      )}
      <SubtitleLines
        lines={lines}
        clock={clock}
        language={language}
        translationLanguage={translationLanguage}
        visibility={visibility}
        words={words}
        wordTimed={wordTimed}
        colours={colours}
        styles={subtitleStyle}
        actions={lineActions}
        reading={reading}
      />
    </div>
  );
}
