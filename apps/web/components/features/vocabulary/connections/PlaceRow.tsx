import type { WordConnection, WordConnectionVideo } from "@linguastream/contracts";
import { Ellipsis, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/watch/lines";
import Sentence from "./Sentence";

export default function PlaceRow({
  video,
  place,
  language,
  selected,
  onPlay,
  onDelete,
}: {
  video: WordConnectionVideo;
  place: WordConnection;
  language: string;
  selected: boolean;
  onPlay(): void;
  onDelete(): void;
}) {
  return (
    <li
      className={cn(
        "grid grid-cols-[32px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-border",
        selected && "outline-2 -outline-offset-2 outline-ring/60",
      )}
    >
      <Button
        size="icon-sm"
        aria-label={`Play ${formatTime(place.start_ms)}`}
        disabled={video.removed}
        onClick={onPlay}
        className="rounded-[9px] bg-play text-play-ink hover:bg-play/90 disabled:bg-raised-2 disabled:text-foreground disabled:opacity-40"
      >
        <Play aria-hidden="true" className="size-3 fill-current" />
      </Button>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-sm leading-normal">
          <Sentence place={place} lang={language} />
        </span>
        {place.translation && <span className="text-[13px] text-text-2">{place.translation}</span>}
        <span className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-text-3">
          <span className="font-mono">{formatTime(place.start_ms)}</span>
          {place.meaning?.gloss && (
            <span className="rounded-sm bg-foreground/8 px-1.5 py-0.5 text-[11px] text-text-2">meaning: {place.meaning.gloss}</span>
          )}
        </span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`More actions: ${formatTime(place.start_ms)}`} className="rounded-md">
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 className="size-4" />
            Delete connection
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
