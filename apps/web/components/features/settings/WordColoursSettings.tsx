"use client";

import {
  DEFAULT_PREFERENCES,
  WORD_SWATCHES,
  type SpokenWordColour,
  type StatusColour,
  type WordColourMode,
  type WordColours,
  type WordSwatch,
} from "@linguastream/contracts";
import { RotateCcw } from "lucide-react";
import { Popover, RadioGroup } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePreferences, useUpdatePreferences } from "@/hooks/usePreferences";
import { ACCENT, COLOURED_STATUSES, SWATCH_COLOURS } from "@/lib/watch/colours";
import { cn } from "@/lib/utils";

type Status = (typeof COLOURED_STATUSES)[number];

const ROWS: Record<
  Status,
  { label: string; description: string; sample: string }
> = {
  unknown: {
    label: "Unknown",
    description: "A word you have not marked yet.",
    sample: "Fischmarkt",
  },
  learning: {
    label: "Learning",
    description: "A word you are studying now.",
    sample: "ruhig",
  },
  known: {
    label: "Known",
    description: "A word you already understand.",
    sample: "essen",
  },
  ignored: {
    label: "Ignored",
    description: "Names and words you skip.",
    sample: "Hamburg",
  },
};

const DEFAULTS = DEFAULT_PREFERENCES.word_colours;

function Sample({
  word,
  colour,
  mode,
}: {
  word: string;
  colour: StatusColour;
  mode: WordColourMode;
}) {
  const { bg, ink } = SWATCH_COLOURS[colour.swatch];
  const style = !colour.on
    ? undefined
    : mode === "background"
      ? { background: bg, color: ink }
      : { color: bg };
  return (
    <span
      lang="de"
      style={style}
      className={cn(
        "inline-flex h-7 items-center rounded-xs px-1.5 text-[15px] font-semibold",
        !colour.on && "text-foreground",
      )}
    >
      {word}
    </span>
  );
}

const colourOf = (id: string) => (id === "accent" ? ACCENT : SWATCH_COLOURS[id as WordSwatch]);

function SwatchPicker<T extends string>({
  label,
  value,
  onChange,
  withAccent = false,
}: {
  label: string;
  value: T;
  onChange(swatch: T): void;
  withAccent?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeSwatch = hovered ?? value;

  const clearHoverTimeout = useCallback(() => {
    if (hoverTimeout.current !== null) {
      clearTimeout(hoverTimeout.current);
      hoverTimeout.current = null;
    }
  }, []);

  const resetHover = useCallback(() => {
    clearHoverTimeout();
    setHovered(null);
  }, [clearHoverTimeout]);

  const handleItemEnter = useCallback(
    (id: string) => {
      clearHoverTimeout();
      hoverTimeout.current = setTimeout(() => {
        setHovered(id);
      }, 250);
    },
    [clearHoverTimeout],
  );

  useEffect(() => {
    return () => clearHoverTimeout();
  }, [clearHoverTimeout]);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetHover();
      }}
    >
      <Popover.Trigger
        aria-label={`Colour for ${label}: ${colourOf(value).label}`}
        className="size-[26px] cursor-pointer rounded-sm border border-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        style={{ background: colourOf(value).bg }}
      />
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          onPointerLeave={resetHover}
          className="z-50 flex flex-col gap-2 rounded-[16px] border border-border bg-popover p-3 shadow-float"
        >
          <span className="text-[13px] font-semibold first-letter:uppercase">{label}</span>
          <RadioGroup.Root
            aria-label={`Colour for ${label}`}
            value={value}
            onValueChange={(next) => {
              resetHover();
              onChange(next as T);
              setOpen(false);
            }}
            className="flex flex-col gap-2"
          >
            {withAccent && (
              <RadioGroup.Item
                value="accent"
                onPointerEnter={() => handleItemEnter("accent")}
                onPointerLeave={clearHoverTimeout}
                aria-label={`${ACCENT.label} (default)`}
                className="group/accent flex h-7 cursor-pointer items-center gap-2 rounded-md px-1 text-[13px] text-text-2 outline-offset-2 hover:bg-raised focus-visible:outline-2 focus-visible:outline-ring data-[state=checked]:text-foreground"
              >
                <span
                  aria-hidden="true"
                  style={{ background: ACCENT.bg }}
                  className="size-5 rounded-[6px] group-data-[state=checked]/accent:outline-2 group-data-[state=checked]/accent:outline-offset-2 group-data-[state=checked]/accent:outline-foreground"
                />
                {ACCENT.label} (default)
              </RadioGroup.Item>
            )}
            <div className="grid grid-flow-col grid-rows-3 gap-1.5">
              {WORD_SWATCHES.map((id) => (
                <RadioGroup.Item
                  key={id}
                  value={id}
                  onPointerEnter={() => handleItemEnter(id)}
                  onPointerLeave={clearHoverTimeout}
                  aria-label={SWATCH_COLOURS[id].label}
                  style={{
                    background: SWATCH_COLOURS[id].bg,
                  }}
                  className="size-6 cursor-pointer rounded-[7px] outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring data-[state=checked]:outline-2 data-[state=checked]:outline-foreground motion-reduce:transition-none"
                />
              ))}
            </div>
          </RadioGroup.Root>
          <span
            key={activeSwatch}
            className="text-[12px] text-text-3 opacity-100 transition-opacity duration-200 motion-reduce:transition-none starting:opacity-0"
          >
            {colourOf(activeSwatch).label}
          </span>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function StatusRow({
  status,
  colours,
  onChange,
}: {
  status: Status;
  colours: WordColours;
  onChange(change: Partial<StatusColour>): void;
}) {
  const row = ROWS[status];
  const colour = colours[status];
  const isDefault =
    colour.on === DEFAULTS[status].on &&
    colour.swatch === DEFAULTS[status].swatch;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_44px_44px_44px] items-center gap-x-2 border-t border-border px-4 py-3 first:border-t-0">
      <div className="grid min-w-0 grid-cols-[112px_minmax(0,1fr)] items-center gap-3 max-[480px]:grid-cols-1 max-[480px]:gap-1">
        <span>
          <Sample word={row.sample} colour={colour} mode={colours.mode} />
        </span>
        <div className="flex min-w-0 flex-col">
          <b className="text-sm font-semibold">{row.label}</b>
          <span className="text-[13px] text-text-3">{row.description}</span>
        </div>
      </div>
      <span className="flex justify-center">
        <SwatchPicker
          label={`${row.label.toLowerCase()} words`}
          value={colour.swatch}
          onChange={(swatch: WordSwatch) => onChange({ swatch })}
        />
      </span>
      <span className="flex justify-center">
        <Switch
          aria-label={`Colour ${row.label.toLowerCase()} words`}
          checked={colour.on}
          onCheckedChange={(on) => onChange({ on })}
        />
      </span>
      <span className="flex justify-center">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Reset ${row.label.toLowerCase()} colour`}
          disabled={isDefault}
          onClick={() => onChange(DEFAULTS[status])}
        >
          <RotateCcw className="size-[15px]" />
        </Button>
      </span>
    </li>
  );
}

export default function WordColoursSettings() {
  const preferences = usePreferences();
  const colours = preferences.word_colours;
  const { mutate: save } = useUpdatePreferences();

  return (
    <section
      aria-labelledby="word-colours-title"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col gap-1">
        <h2 id="word-colours-title" className="text-xl font-bold">
          Word colours
        </h2>
        <p className="text-[13px] text-text-3">
          How words are marked by how well you know them.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-raised px-4 py-3.5">
        <div className="flex min-w-0 flex-col">
          <b className="text-sm font-semibold">Show the colour as</b>
          <span className="text-[13px] text-text-3">
            On the video. The transcript always uses text colour.
          </span>
        </div>
        <ToggleGroup
          type="single"
          variant="segmented"
          aria-label="Show the colour as"
          value={colours.mode}
          onValueChange={(mode) =>
            mode && save({ word_colours: { mode: mode as WordColourMode } })
          }
        >
          <ToggleGroupItem value="background">Background</ToggleGroupItem>
          <ToggleGroupItem value="text">Text colour</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="flex items-center justify-between gap-6 rounded-xl bg-raised px-4 py-3.5">
        <div className="flex min-w-0 flex-col">
          <b id="mark-spoken-label" className="text-sm font-semibold">
            Mark the word being spoken
          </b>
          <span className="text-[13px] text-text-3">
            Underlines each word as it is said, on videos with automatic captions.
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-5">
          <SwatchPicker
            label="the spoken word"
            value={preferences.spoken_word_colour}
            onChange={(colour: SpokenWordColour) => save({ spoken_word_colour: colour })}
            withAccent
          />
          <Switch
            aria-labelledby="mark-spoken-label"
            checked={preferences.mark_spoken_word}
            onCheckedChange={(on) => save({ mark_spoken_word: on })}
          />
        </div>
      </div>

      <div className="rounded-xl bg-raised">
        <div
          aria-hidden="true"
          className="grid grid-cols-[minmax(0,1fr)_44px_44px_44px] gap-x-2 border-b border-border px-4 pt-3 pb-2 text-center text-[11px] font-semibold tracking-[0.05em] text-text-3"
        >
          <span />
          <span>COLOUR</span>
          <span>ON</span>
          <span>RESET</span>
        </div>
        <ul>
          {COLOURED_STATUSES.map((status) => (
            <StatusRow
              key={status}
              status={status}
              colours={colours}
              onChange={(change) =>
                save({ word_colours: { [status]: change } })
              }
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
