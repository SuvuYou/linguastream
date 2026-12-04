"use client";

import { SUBTITLE_SIZE, type LineEnd } from "@linguastream/contracts";
import { ArrowRight, Pause, Play, Repeat, Settings } from "lucide-react";
import { useState } from "react";
import TranscriptSizeControl from "@/components/features/settings/TranscriptSizeControl";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { NumberInput } from "@/components/ui/number-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePreferences, useUpdatePreferences } from "@/hooks/usePreferences";
import { useSettingsDialog } from "@/hooks/useSettingsDialog";
import { SPEEDS } from "@/lib/watch/speed";

export const LINE_END_MODES = [
  { value: "continue", label: "Normal", Icon: Play },
  { value: "pause", label: "Pause", Icon: Pause },
  { value: "repeat", label: "Repeat", Icon: Repeat },
] as const satisfies readonly { value: LineEnd; label: string; Icon: unknown }[];

function Caption({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center text-xs font-semibold text-text-3">{children}</span>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 border-t border-white/6 px-3 py-2.5 text-sm first:border-t-0">
      <span className="flex-1">{label}</span>
      {children}
    </div>
  );
}

export default function PlayerSettingsMenu({
  lineEnd,
  rate,
  disabled,
  triggerClassName,
  onLineEnd,
  onRate,
}: {
  lineEnd: LineEnd;
  rate: number;
  disabled: boolean;
  triggerClassName: string;
  onLineEnd(mode: LineEnd): void;
  onRate(rate: number): void;
}) {
  const [open, setOpen] = useState(false);
  const preferences = usePreferences();
  const { mutate: save } = useUpdatePreferences();
  const showSettings = useSettingsDialog((state) => state.show);
  const sizes = preferences.subtitle_style;

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
      <PopoverContent side="top" align="end" sideOffset={10} aria-label="Player settings" className="dark w-[340px] gap-3 rounded-[20px] p-3">
        <Caption>
          When a line ends
          <Kbd className="ml-auto">R</Kbd>
        </Caption>
        <ToggleGroup
          type="single"
          variant="option"
          aria-label="When a line ends"
          className="grid w-full grid-cols-3 gap-1.5"
          value={lineEnd}
          onValueChange={(value) => value && onLineEnd(value as LineEnd)}
        >
          {LINE_END_MODES.map(({ value, label, Icon }) => (
            <ToggleGroupItem key={value} value={value} className="h-[70px] rounded-[14px]">
              <Icon className="size-[18px]" aria-hidden="true" />
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <Caption>Speed</Caption>
        <ToggleGroup
          type="single"
          aria-label="Speed"
          className="grid w-full grid-cols-5 gap-1 rounded-xl bg-black/25 p-1"
          value={String(rate)}
          onValueChange={(value) => value && onRate(Number(value))}
        >
          {SPEEDS.map((speed) => (
            <ToggleGroupItem key={speed} value={String(speed)} className="rounded-lg px-0">
              {speed === 1 ? "1×" : speed}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <div className="rounded-[14px] bg-black/22">
          <Row label="Original size">
            <NumberInput
              aria-label="Original size in pixels"
              value={sizes.original.size}
              min={SUBTITLE_SIZE.min}
              max={SUBTITLE_SIZE.max}
              className="bg-transparent [&_input]:bg-transparent"
              onValueChange={(size) => save({ subtitle_style: { original: { size } } })}
            />
          </Row>
          <Row label="Translation size">
            <NumberInput
              aria-label="Translation size in pixels"
              value={sizes.translation.size}
              min={SUBTITLE_SIZE.min}
              max={SUBTITLE_SIZE.max}
              className="bg-transparent [&_input]:bg-transparent"
              onValueChange={(size) => save({ subtitle_style: { translation: { size } } })}
            />
          </Row>
          <Row label="Transcript text">
            <TranscriptSizeControl
              value={preferences.transcript_size}
              onChange={(transcript_size) => save({ transcript_size })}
            />
          </Row>
          <Row label="Pause while reading subtitles">
            <Switch
              aria-label="Pause while reading subtitles"
              checked={preferences.pause_while_reading}
              onCheckedChange={(pause_while_reading) => save({ pause_while_reading })}
            />
          </Row>
          <Row label="Read-along highlight">
            <Switch
              aria-label="Read-along highlight"
              checked={preferences.mark_spoken_word}
              onCheckedChange={(mark_spoken_word) => save({ mark_spoken_word })}
            />
          </Row>
          <Row label="Translation on hover">
            <Switch
              aria-label="Translation on hover"
              checked={preferences.hover_translation}
              onCheckedChange={(hover_translation) => save({ hover_translation })}
            />
          </Row>
        </div>

        <Button
          variant="secondary"
          className="h-10 w-full rounded-xl bg-white/8 text-sm hover:bg-white/12"
          onClick={() => {
            setOpen(false);
            showSettings("subtitles");
          }}
        >
          All settings
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Button>
      </PopoverContent>
    </Popover>
  );
}
