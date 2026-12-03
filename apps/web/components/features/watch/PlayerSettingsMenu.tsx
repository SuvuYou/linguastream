"use client";

import type { LineEnd } from "@linguastream/contracts";
import { Pause, Play, Repeat, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export const LINE_END_MODES = [
  { value: "continue", label: "Normal", Icon: Play },
  { value: "pause", label: "Pause", Icon: Pause },
  { value: "repeat", label: "Repeat", Icon: Repeat },
] as const satisfies readonly { value: LineEnd; label: string; Icon: unknown }[];

export default function PlayerSettingsMenu({
  lineEnd,
  disabled,
  triggerClassName,
  onLineEnd,
}: {
  lineEnd: LineEnd;
  disabled: boolean;
  triggerClassName: string;
  onLineEnd(mode: LineEnd): void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled}
          aria-label="Player settings"
          className={`${triggerClassName} data-[state=open]:bg-tab-on data-[state=open]:text-accent-text`}
        >
          <Settings className="size-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" sideOffset={10} aria-label="Player settings" className="w-[300px]">
        <span className="flex items-center text-[13px] font-semibold text-text-2">
          When a line ends
          <Kbd className="ml-auto">R</Kbd>
        </span>
        <ToggleGroup
          type="single"
          variant="option"
          aria-label="When a line ends"
          className="w-full"
          value={lineEnd}
          onValueChange={(value) => value && onLineEnd(value as LineEnd)}
        >
          {LINE_END_MODES.map(({ value, label, Icon }) => (
            <ToggleGroupItem key={value} value={value}>
              <Icon className="size-[18px]" aria-hidden="true" />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </PopoverContent>
    </Popover>
  );
}
