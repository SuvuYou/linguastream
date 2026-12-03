"use client";

import { useContext, useEffect, useRef } from "react";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type { VideoPlayer } from "@/lib/watch/video-player";

export interface PreviewInfo {
  status: "loading" | "ready" | "not-embeddable" | "unavailable";
  title: string;
  author: string;
  durationMs: number | null;
  /** undefined while checking, null when the player can't tell. */
  languages: string[] | null | undefined;
}

export interface PreviewPlayer {
  playing: boolean;
  startMuted(): void;
  pause(): void;
}

export const LOADING: PreviewInfo = { status: "loading", title: "", author: "", durationMs: null, languages: undefined };

const NOT_EMBEDDABLE = new Set([101, 150]);

/** The video in the official embed; everything about it is read in the browser (D-007, D-154). */
export default function VideoPreview({
  youtubeVideoId,
  onInfo,
  playerRef,
}: {
  youtubeVideoId: string;
  onInfo(info: PreviewInfo): void;
  playerRef: React.RefObject<PreviewPlayer | null>;
}) {
  const factory = useContext(VideoPlayerFactoryContext);
  const hostRef = useRef<HTMLDivElement>(null);
  const report = useRef(onInfo);
  useEffect(() => {
    report.current = onInfo;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let player: VideoPlayer | null = null;
    let playing = false;
    const mount = document.createElement("div");
    host.replaceChildren(mount);
    report.current(LOADING);

    void factory(
      mount,
      { youtubeVideoId, startSeconds: 0 },
      {
        onReady: () => {
          if (disposed || !player) return;
          const ready = player;
          const info = ready.videoInfo?.() ?? { title: "", author: "" };
          const seconds = ready.getDuration();
          const base: PreviewInfo = {
            status: "ready",
            title: info.title,
            author: info.author,
            durationMs: seconds > 0 ? Math.round(seconds * 1000) : null,
            languages: undefined,
          };
          report.current(base);
          void (ready.captionLanguages?.() ?? Promise.resolve(null)).then(
            (languages) => !disposed && report.current({ ...base, languages }),
            () => !disposed && report.current({ ...base, languages: null }),
          );
        },
        onPlayingChange: (value) => {
          playing = value;
        },
        onError: (code) => {
          if (!disposed) report.current({ ...LOADING, status: NOT_EMBEDDABLE.has(code) ? "not-embeddable" : "unavailable" });
        },
      },
    )
      .then((created) => {
        if (disposed) created.destroy();
        else {
          player = created;
          playerRef.current = {
            get playing() {
              return playing;
            },
            startMuted: () => {
              created.mute();
              created.play();
            },
            pause: () => created.pause(),
          };
        }
      })
      .catch(() => !disposed && report.current({ ...LOADING, status: "unavailable" }));

    return () => {
      disposed = true;
      playerRef.current = null;
      player?.destroy();
      host.replaceChildren();
    };
  }, [factory, youtubeVideoId, playerRef]);

  return <div ref={hostRef} aria-label="Video preview" className="aspect-video w-full overflow-hidden rounded-xl bg-inset" />;
}
