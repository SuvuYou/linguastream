import type { WordConnection, WordConnectionVideo } from "@linguastream/contracts";
import { useState } from "react";
import { coverTint, thumbnailUrl } from "@/lib/library/format";
import { placeKey, plural } from "./places";
import PlaceRow from "./PlaceRow";

export default function VideoGroup({
  video,
  language,
  selected,
  onPlay,
  onDelete,
}: {
  video: WordConnectionVideo;
  language: string;
  selected: string | null;
  onPlay(place: WordConnection): void;
  onDelete(place: WordConnection): void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  return (
    <section aria-label={video.title} className="overflow-hidden rounded-2xl bg-panel">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span
          style={{ "--tint": coverTint(video.video_id ?? video.title) } as React.CSSProperties}
          className="relative h-10 w-[72px] flex-none overflow-hidden rounded-lg bg-linear-135 from-[color-mix(in_srgb,var(--tint)_22%,var(--raised-2))] to-inset"
        >
          {video.youtube_video_id && !thumbFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailUrl(video.youtube_video_id)}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setThumbFailed(true)}
              className="absolute inset-0 size-full object-cover"
            />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <h2 className="truncate text-sm font-semibold">{video.title}</h2>
          <span className="text-[13px] text-text-3">
            {[video.removed ? "Can't be played" : video.channel_name, plural(video.connections.length, "connection")]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </header>
      <ul>
        {video.connections.map((place) => (
          <PlaceRow
            key={placeKey(video, place)}
            video={video}
            place={place}
            language={language}
            selected={selected === placeKey(video, place)}
            onPlay={() => onPlay(place)}
            onDelete={() => onDelete(place)}
          />
        ))}
      </ul>
    </section>
  );
}
