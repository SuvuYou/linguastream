"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

export interface ReadingPause {
  paused: boolean;
  onPointerEnter(event: PointerEvent): void;
  onPointerLeave(event: PointerEvent): void;
}

export function useReadingPause(
  player: { playing: boolean; toggle(): void },
  { enabled, resume, holding }: { enabled: boolean; resume: boolean; holding: boolean },
): ReadingPause {
  const { playing, toggle } = player;
  const [paused, setPaused] = useState(false);
  const hovering = useRef(false);
  const latest = useRef({ playing, resume, holding, paused });
  useEffect(() => {
    latest.current = { playing, resume, holding, paused };
  });

  const [seenPlaying, setSeenPlaying] = useState(playing);
  if (playing !== seenPlaying) {
    setSeenPlaying(playing);
    if (playing && paused) setPaused(false);
  }

  const release = useCallback(() => {
    setPaused(false);
    if (latest.current.resume && !latest.current.playing) toggle();
  }, [toggle]);

  useEffect(() => {
    if (!holding && latest.current.paused && !hovering.current) release();
  }, [holding, release]);

  const onPointerEnter = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      hovering.current = true;
      if (!enabled || !latest.current.playing || latest.current.paused) return;
      setPaused(true);
      toggle();
    },
    [enabled, toggle],
  );

  const onPointerLeave = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      hovering.current = false;
      if (!latest.current.paused || latest.current.holding) return;
      release();
    },
    [release],
  );

  return { paused, onPointerEnter, onPointerLeave };
}
