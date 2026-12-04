"use client";

import type { Line } from "@linguastream/contracts";
import { Bookmark, Copy, Rows3, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import type { LineActions } from "@/hooks/useSavedLines";
import { cn } from "@/lib/utils";

export default function LineToolbar({ line, actions }: { line: Line; actions: LineActions }) {
  const saved = actions.isSaved(line);
  return (
    <span className="pointer-events-none absolute right-0 bottom-full pb-1.5 opacity-0 transition-opacity duration-150 group-focus-within/line:pointer-events-auto group-focus-within/line:opacity-100 group-hover/line:pointer-events-auto group-hover/line:opacity-100 motion-reduce:transition-none @max-[600px]:hidden">
      <span
        role="toolbar"
        aria-label="Line actions"
        className="flex gap-0.5 rounded-xl border border-white/8 bg-glass p-1 backdrop-blur-[16px]"
      >
        <Button variant="ghost" size="icon-sm" aria-label="Replay line" onClick={() => actions.onReplay(line)}>
          <RotateCcw />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Copy line" onClick={() => actions.onCopy(line)}>
          <Copy />
        </Button>
        <Toggle
          aria-label="Save line"
          pressed={saved}
          onPressedChange={() => actions.onToggleSave(line)}
          className="size-8 px-0"
        >
          <Bookmark className={cn(saved && "fill-current")} />
        </Toggle>
        {actions.breakdown && (
          <Toggle
            aria-label="Breakdown"
            aria-keyshortcuts="G"
            pressed={actions.breakdown.index === line.index}
            onPressedChange={() => actions.breakdown!.onToggle(line)}
            className="size-8 px-0"
          >
            <Rows3 />
          </Toggle>
        )}
      </span>
    </span>
  );
}
