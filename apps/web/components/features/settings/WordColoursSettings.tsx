"use client";

import {
  DEFAULT_PREFERENCES,
  HOVER_ACTIONS,
  WORD_ACTIONS,
  type ReadAlongStyle,
  type WordAction,
  type SpokenWordColour,
  type StatusColour,
  type WordColourMode,
  type WordColours,
  type WordSwatch,
} from "@linguastream/contracts";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePreferences, useUpdatePreferences } from "@/hooks/usePreferences";
import { COLOURED_STATUSES, SWATCH_COLOURS, textColour } from "@/lib/watch/colours";
import SwatchPicker from "./SwatchPicker";
import { cn } from "@/lib/utils";
import { dimmed, spokenClass } from "@/lib/watch/read-along";
import { GESTURE_ROWS, WORD_ACTION_LABELS } from "@/lib/watch/gestures";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

const READ_ALONG: { value: ReadAlongStyle; label: string }[] = [
  { value: "underline", label: "Underline" },
  { value: "highlighter", label: "Highlighter" },
  { value: "fill", label: "Word fill" },
  { value: "focus", label: "Focus" },
];

const PREVIEW = ["ist", "hier", "fast"];

function ReadAlongPreview({ style }: { style: ReadAlongStyle }) {
  return (
    <span aria-hidden="true" lang="de" className="text-base font-semibold text-foreground">
      {PREVIEW.map((word, n) => (
        <span key={word}>
          <span className={cn(n === 1 && spokenClass(style, "transcript"), dimmed(style, 1, n) && "opacity-40")}>
            {word}
          </span>
          {n < PREVIEW.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}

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
      : { color: textColour(colour.swatch) };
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
            Marks each word as it is said, on videos with automatic captions.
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

      {preferences.mark_spoken_word && (
        <ToggleGroup
          type="single"
          variant="option"
          aria-label="Highlight style"
          value={preferences.read_along_style}
          onValueChange={(style) => style && save({ read_along_style: style as ReadAlongStyle })}
          className="grid w-full grid-cols-2 sm:grid-cols-4"
          style={
            {
              "--spoken":
                preferences.spoken_word_colour === "accent"
                  ? "var(--primary)"
                  : textColour(preferences.spoken_word_colour),
            } as React.CSSProperties
          }
        >
          {READ_ALONG.map(({ value, label }) => (
            <ToggleGroupItem key={value} value={value} aria-label={label}>
              <ReadAlongPreview style={value} />
              <span className="text-xs font-normal text-text-2">{label}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}

      <div className="flex items-center justify-between gap-6 rounded-xl bg-raised px-4 py-3.5">
        <div className="flex min-w-0 flex-col">
          <b id="hover-translation-label" className="text-sm font-semibold">
            Translation on hover
          </b>
          <span className="text-[13px] text-text-3">
            Pointing at a word in the subtitles, the transcript or the Words tab shows its translation.
          </span>
        </div>
        <Switch
          aria-labelledby="hover-translation-label"
          checked={preferences.hover_translation}
          onCheckedChange={(on) => save({ hover_translation: on })}
        />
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

      <section aria-labelledby="gestures-title" className="flex flex-col gap-2">
        <h3 id="gestures-title" className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
          Gestures
        </h3>
        <div className="rounded-xl bg-raised">
          {GESTURE_ROWS.map(({ gesture, label, description }) => (
            <div
              key={gesture}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border px-4 py-3 first:border-t-0"
            >
              <div className="flex min-w-0 flex-col">
                <b className="text-sm font-semibold">{label}</b>
                <span className="text-[13px] text-text-3">{description}</span>
              </div>
              <Select
                value={preferences.word_gestures[gesture]}
                onValueChange={(action) => save({ word_gestures: { [gesture]: action as WordAction } })}
              >
                <SelectTrigger aria-label={label} className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(gesture === "hover" ? HOVER_ACTIONS : WORD_ACTIONS).map((action) => (
                    <SelectItem key={action} value={action}>
                      {WORD_ACTION_LABELS[action]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
