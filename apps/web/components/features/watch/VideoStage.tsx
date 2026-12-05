"use client";

import type { RefObject } from "react";
import type { PlayerStatus } from "@/hooks/useVideoPlayer";
import { cn } from "@/lib/utils";
import PlayerCover from "./PlayerCover";

export default function VideoStage({
  hostRef,
  status,
  youtubeVideoId,
  started = false,
  buffering = false,
  theater = false,
  fullscreen = false,
  onToggle,
  children,
}: {
  hostRef: RefObject<HTMLDivElement | null>;
  status: PlayerStatus;
  youtubeVideoId: string;
  started?: boolean;
  buffering?: boolean;
  theater?: boolean;
  fullscreen?: boolean;
  onToggle(): void;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "dark @container relative mx-auto aspect-video w-full overflow-hidden rounded-3xl bg-inset [view-transition-name:watch-video] @max-[600px]:max-w-none @max-[600px]:rounded-none",
        theater && "shadow-[0_30px_80px_rgba(0,0,0,0.5)]",
        fullscreen && "rounded-none",
      )}
    >
      <div
        ref={hostRef}
        onClick={onToggle}
        className="absolute inset-0 [&_iframe]:pointer-events-none [&_iframe]:size-full"
      />
      {status !== "error" && (
        <PlayerCover youtubeVideoId={youtubeVideoId} started={started} buffering={status === "ready" && buffering} />
      )}
      {status === "error" && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-text-2"
        >
          This video can&apos;t play here. The transcript still works.
        </div>
      )}
      {children}
    </div>
  );
}
