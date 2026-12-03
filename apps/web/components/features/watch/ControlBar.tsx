"use client";

import type { Line, LineEnd, SubtitleVisibility } from "@linguastream/contracts";
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { VideoPlayerControls } from "@/hooks/useVideoPlayer";
import { formatTime, lineTargets, type LineTargets } from "@/lib/watch/lines";
import { useClockValue, type PlaybackClock } from "@/lib/watch/playback-clock";
import PlayerSettingsMenu from "./PlayerSettingsMenu";
import SeekBar from "./SeekBar";
import SubtitleVisibilityMenu from "./SubtitleVisibilityMenu";

export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const;

const iconButton =
  "flex size-10 items-center justify-center rounded-md text-foreground transition-colors hover:bg-raised-2 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-45 disabled:hover:bg-transparent";

function CurrentTime({ clock }: { clock: PlaybackClock }) {
  const seconds = useClockValue(clock, (ms) => Math.floor(ms / 1000));
  return <>{formatTime(seconds * 1000)}</>;
}

const LINE_BUTTONS = [
  { target: "previous", label: "Previous line", key: "A", Icon: SkipBack },
  { target: "repeat", label: "Repeat line", key: "S", Icon: RotateCcw },
  { target: "next", label: "Next line", key: "D", Icon: SkipForward },
] as const;

function LineButtons({
  lines,
  clock,
  onJump,
}: {
  lines: readonly Line[] | null;
  clock: PlaybackClock;
  onJump(target: keyof LineTargets): void;
}) {
  const available = useClockValue(clock, (ms) => {
    if (!lines) return "";
    const targets = lineTargets(lines, ms);
    return LINE_BUTTONS.map((b) =>
      targets[b.target] === null ? "0" : "1",
    ).join("");
  });

  return LINE_BUTTONS.map(({ target, label, key, Icon }, i) => (
    <Tooltip key={target}>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onJump(target)}
          disabled={available[i] !== "1"}
          aria-label={`${label} (${key})`}
          aria-keyshortcuts={key}
          className={iconButton}
        >
          <Icon className="size-5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {label}
        <Kbd>{key}</Kbd>
      </TooltipContent>
    </Tooltip>
  ));
}

export default function ControlBar({
  player,
  clock,
  fallbackDurationMs,
  lines,
  onJumpToLine,
  lineEnd,
  onLineEnd,
  subtitles,
}: {
  player: VideoPlayerControls;
  clock: PlaybackClock;
  fallbackDurationMs: number | null;
  lines: readonly Line[] | null;
  onJumpToLine(target: keyof LineTargets): void;
  lineEnd: LineEnd;
  onLineEnd(mode: LineEnd): void;
  subtitles: {
    visibility: SubtitleVisibility;
    language: string;
    translationLanguage: string | null;
    onChange(change: Partial<SubtitleVisibility>): void;
  };
}) {
  const ready = player.status === "ready";
  const durationMs = player.durationMs ?? fallbackDurationMs ?? 0;
  const silent = player.muted || player.volume === 0;

  return (
    <div
      aria-label="Player controls"
      role="group"
      className="flex flex-wrap items-center gap-1 rounded-2xl bg-raised p-1.5 @max-[600px]:rounded-none"
    >
      <SeekBar
        clock={clock}
        durationMs={durationMs}
        disabled={!ready}
        onSeek={player.seek}
      />
      <Button
        size="icon-lg"
        onClick={player.toggle}
        disabled={!ready}
        aria-label={player.playing ? "Pause (Space)" : "Play (Space)"}
        className="bg-play text-play-ink transition-[filter] hover:bg-play hover:brightness-110 disabled:opacity-45"
      >
        {player.playing ? (
          <Pause className="size-5 fill-current" />
        ) : (
          <Play className="size-5 fill-current" />
        )}
      </Button>
      <LineButtons lines={lines} clock={clock} onJump={onJumpToLine} />
      <span className="px-2 font-mono text-xs text-text-3 tabular-nums">
        <CurrentTime clock={clock} />
        <span className="@max-[600px]:hidden"> / {formatTime(durationMs)}</span>
      </span>
      <span className="flex-1" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            disabled={!ready}
            aria-label={`Playback speed: ${player.rate}×`}
            className={`${iconButton} w-auto px-2.5 font-mono text-[13px]`}
          >
            {player.rate}×
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuRadioGroup
            value={String(player.rate)}
            onValueChange={(v) => player.setRate(Number(v))}
          >
            {SPEEDS.map((speed) => (
              <DropdownMenuRadioItem
                key={speed}
                value={String(speed)}
                className="font-mono"
              >
                {speed}×
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        variant="ghost"
        size="icon"
        onClick={player.toggleMute}
        disabled={!ready}
        aria-label={silent ? "Unmute" : "Mute"}
        className={iconButton}
      >
        {silent ? (
          <VolumeX className="size-5" />
        ) : (
          <Volume2 className="size-5" />
        )}
      </Button>
      <Slider
        min={0}
        max={100}
        value={[player.muted ? 0 : player.volume]}
        onValueChange={([value]) => player.setVolume(value ?? 0)}
        disabled={!ready}
        aria-label="Volume"
        className="mx-1 w-20 data-disabled:opacity-45 @max-[600px]:hidden"
      />
      <PlayerSettingsMenu lineEnd={lineEnd} disabled={!ready} triggerClassName={iconButton} onLineEnd={onLineEnd} />
      <SubtitleVisibilityMenu
        {...subtitles}
        disabled={!ready}
        triggerClassName={iconButton}
      />
    </div>
  );
}
