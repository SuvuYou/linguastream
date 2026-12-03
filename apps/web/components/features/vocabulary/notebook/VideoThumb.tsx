import { useState } from "react";
import { coverTint, thumbnailUrl } from "@/lib/library/format";
import { cn } from "@/lib/utils";

export default function VideoThumb({ id, youtubeVideoId, className }: { id: string; youtubeVideoId: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden="true"
      style={{ "--tint": coverTint(id) } as React.CSSProperties}
      className={cn(
        "relative block aspect-video shrink-0 overflow-hidden rounded-sm bg-linear-135 from-[color-mix(in_srgb,var(--tint)_22%,var(--raised-2))] to-inset",
        className,
      )}
    >
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl(youtubeVideoId)}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}
