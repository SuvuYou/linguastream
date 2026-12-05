"use client";

import { LoaderCircle } from "lucide-react";
import { posterUrl } from "@/lib/library/format";

export default function PlayerCover({
  youtubeVideoId,
  started,
  buffering,
}: {
  youtubeVideoId: string;
  started: boolean;
  buffering: boolean;
}) {
  return (
    <>
      {!started && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          data-poster=""
          src={posterUrl(youtubeVideoId)}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
      )}
      {buffering && (
        <span role="status" aria-label="Loading video" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <LoaderCircle className="size-9 animate-spin text-white/85 drop-shadow motion-reduce:animate-none" aria-hidden="true" />
        </span>
      )}
    </>
  );
}
