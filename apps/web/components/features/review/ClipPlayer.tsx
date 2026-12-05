"use client";

import type { ReviewConnection } from "@linguastream/contracts";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import PlayerCover from "@/components/features/watch/PlayerCover";
import { useVideoPlayer } from "@/hooks/useVideoPlayer";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import { formatTime } from "@/lib/watch/lines";

export default function ClipPlayer({
  clip,
  autoPlay = false,
}: {
  clip: Pick<ReviewConnection, "youtube_video_id" | "start_ms" | "end_ms">;
  autoPlay?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const clock = useMemo(() => createPlaybackClock(clip.start_ms), [clip.start_ms]);
  const player = useVideoPlayer(hostRef, clip.youtube_video_id, clip.start_ms, clock);
  const { playing, toggle, seek } = player;

  useEffect(
    () =>
      clock.subscribe(() => {
        if (playing && clock.get() >= clip.end_ms) toggle();
      }),
    [clock, playing, toggle, clip.end_ms],
  );

  const playClip = () => {
    seek(clip.start_ms);
    if (!playing) toggle();
  };

  const ready = player.status === "ready";
  const autoPlayed = useRef(false);
  useEffect(() => {
    if (!autoPlay || !ready || autoPlayed.current) return;
    autoPlayed.current = true;
    seek(clip.start_ms);
    toggle();
  }, [autoPlay, ready, seek, toggle, clip.start_ms]);
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-inset">
      <div ref={hostRef} className="pointer-events-none absolute inset-0 [&_iframe]:size-full" />
      {player.status !== "error" && (
        <PlayerCover youtubeVideoId={clip.youtube_video_id} started={player.started} buffering={ready && player.buffering} />
      )}
      {player.status === "error" && (
        <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-text-3">
          This clip can&apos;t play here.
        </p>
      )}
      <div className="absolute inset-x-4 bottom-4 flex items-center gap-2">
        <Button
          size="icon"
          aria-label={playing ? "Pause clip" : "Play clip"}
          disabled={!ready}
          onClick={playing ? toggle : playClip}
          className="size-11 rounded-xl bg-play text-play-ink hover:bg-play/90"
        >
          {playing ? (
            <Pause className="size-5" aria-hidden="true" />
          ) : (
            <Play className="size-5" aria-hidden="true" />
          )}
        </Button>
        <span className="rounded-xs bg-subtitle-backing/70 px-2 py-0.5 font-mono text-xs text-text-2">
          {formatTime(clip.start_ms)}–{formatTime(clip.end_ms)}
        </span>
        <Button
          size="sm"
          variant="ghost"
          disabled={!ready}
          onClick={playClip}
          className="ml-auto bg-subtitle-backing/60 text-foreground hover:bg-subtitle-backing/80"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" /> Replay
        </Button>
      </div>
    </div>
  );
}
