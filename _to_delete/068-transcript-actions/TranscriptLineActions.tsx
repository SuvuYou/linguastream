"use client";

import type { Line } from "@linguastream/contracts";
import { Bookmark, Play, Repeat2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

export interface TranscriptActions {
  onPlay(line: Line): void;
  onLoop(line: Line): void;
  isSaved(line: Line): boolean;
  onToggleSave(line: Line): void;
}

const chip = "h-8 gap-1.5 rounded-lg bg-white/7 px-2.5 text-xs text-foreground hover:bg-white/12";

export default function TranscriptLineActions({
  line,
  actions,
  loopLabel,
}: {
  line: Line;
  actions: TranscriptActions;
  loopLabel: string;
}) {
  const saved = actions.isSaved(line);
  return (
    <div role="toolbar" aria-label="Line actions" className="flex gap-1 px-3 pb-2.5">
      <Button
        size="icon-sm"
        aria-label="Play this line"
        onClick={() => actions.onPlay(line)}
        className="bg-play text-play-ink hover:bg-play hover:brightness-110"
      >
        <Play className="size-3 fill-current" />
      </Button>
      <Button variant="ghost" className={chip} onClick={() => actions.onLoop(line)}>
        <Repeat2 className="size-3.5" aria-hidden="true" />
        {loopLabel}
      </Button>
      <Toggle
        pressed={saved}
        onPressedChange={() => actions.onToggleSave(line)}
        className={cn(chip, "data-[state=on]:bg-tab-on data-[state=on]:text-accent-text")}
      >
        <Bookmark className={cn("size-3.5", saved && "fill-current")} aria-hidden="true" />
        Save line
      </Toggle>
    </div>
  );
}
