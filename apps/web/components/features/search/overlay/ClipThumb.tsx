import type { SearchClip } from "@linguastream/contracts";
import { Play } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { coverTint, thumbnailUrl } from "@/lib/library/format";
import { formatTime } from "@/lib/watch/lines";

export default function ClipThumb({ clip, onPreview }: { clip: SearchClip; onPreview(): void }) {
  const [thumbFailed, setThumbFailed] = useState(false);
  return (
    <Button
      variant="ghost"
      aria-label={`Play this clip, ${formatTime(clip.start_ms)}`}
      onClick={onPreview}
      style={{ "--tint": coverTint(clip.video_id) } as React.CSSProperties}
      className="relative aspect-video h-auto w-full overflow-hidden rounded-md bg-linear-135 from-[color-mix(in_srgb,var(--tint)_22%,var(--raised-2))] to-inset p-0 hover:bg-transparent"
    >
      {!thumbFailed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl(clip.youtube_video_id)}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setThumbFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      <Play aria-hidden="true" className="relative size-4 fill-white text-white drop-shadow" />
      <span className="dark absolute right-1 bottom-1 rounded-xs bg-black/70 px-1 font-mono text-[10px]">
        {formatTime(clip.start_ms)}
      </span>
    </Button>
  );
}
