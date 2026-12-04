"use client";

import {
  DARK_INK_SWATCHES,
  DEFAULT_PREFERENCES,
  LIGHT_INK_SWATCHES,
  SUBTITLE_FONTS,
  SUBTITLE_SIZE,
  SUBTITLE_SWATCHES,
  type SubtitleFont,
  type SubtitleOutline,
  type SubtitleSwatch,
  type OriginalTrackStyle,
  type OriginalTrackStyleChange,
  type TrackStyle,
  type TrackStyleChange,
  type LineEnd,
  type WordColours,
  type WordStatus,
} from "@linguastream/contracts";
import { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { NumberInput } from "@/components/ui/number-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePreferences, useUpdatePreferences } from "@/hooks/usePreferences";
import { SWATCH_COLOURS, subtitleSwatchColour, textColour } from "@/lib/watch/colours";
import { FONT_LABELS, subtitleStyle, wordInk } from "@/lib/watch/subtitle-style";
import SwatchPicker from "./SwatchPicker";
import TranscriptSizeControl from "./TranscriptSizeControl";

type Track = "original" | "translation";

const TRACKS: Record<Track, { name: string; title: string }> = {
  original: { name: "Original", title: "Original subtitle style" },
  translation: { name: "Translation", title: "Translation subtitle style" },
};

const LINE_END_OPTIONS: { value: LineEnd; label: string }[] = [
  { value: "continue", label: "Keep playing" },
  { value: "pause", label: "Pause after each line" },
  { value: "repeat", label: "Repeat each line" },
];

const OUTLINES: { value: SubtitleOutline; label: string }[] = [
  { value: "none", label: "None" },
  { value: "shadow", label: "Shadow" },
  { value: "outline", label: "Outline" },
];

export function styleSummary(style: TrackStyle) {
  const colour = subtitleSwatchColour(style.colour).label.toLowerCase();
  return `${style.size} px · ${colour} · background ${style.background_opacity} %`;
}

function sameStyle(a: TrackStyle, b: TrackStyle) {
  return (Object.keys(a) as (keyof TrackStyle)[]).every((key) => a[key] === b[key]);
}

function Row({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border px-4 py-3 first:border-t-0">
      <div className="flex min-w-0 flex-col">
        <b className="text-sm font-semibold">{label}</b>
        {description && <span className="text-[13px] text-text-3">{description}</span>}
      </div>
      <div className="flex shrink-0 items-center gap-3">{children}</div>
    </div>
  );
}

function OpacitySlider({ label, value, onChange }: { label: string; value: number; onChange(value: number): void }) {
  const [draft, setDraft] = useState<number | null>(null);
  return (
    <>
      <Slider
        aria-label={label}
        className="w-32"
        min={0}
        max={100}
        step={1}
        value={[draft ?? value]}
        onValueChange={([next]) => setDraft(next ?? null)}
        onValueCommit={([next]) => {
          setDraft(null);
          if (next !== undefined && next !== value) onChange(next);
        }}
      />
      <span className="w-10 text-right font-mono text-xs text-text-2">{draft ?? value}%</span>
    </>
  );
}

function Colour({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SubtitleSwatch;
  onChange(swatch: SubtitleSwatch): void;
}) {
  return <SwatchPicker label={label} value={value} onChange={onChange} swatches={SUBTITLE_SWATCHES} />;
}

function WordInkRow({
  style,
  onChange,
}: {
  style: OriginalTrackStyle;
  onChange(change: OriginalTrackStyleChange): void;
}) {
  return (
    <Row label="Text on coloured words" description="Each word chip uses whichever reads better on it.">
      <span className="text-[13px] text-text-3">Light</span>
      <SwatchPicker
        label="light word text"
        value={style.word_ink_light}
        onChange={(word_ink_light) => onChange({ word_ink_light })}
        swatches={LIGHT_INK_SWATCHES}
      />
      <span className="text-[13px] text-text-3">Dark</span>
      <SwatchPicker
        label="dark word text"
        value={style.word_ink_dark}
        onChange={(word_ink_dark) => onChange({ word_ink_dark })}
        swatches={DARK_INK_SWATCHES}
      />
    </Row>
  );
}

function TrackStyleFields({
  track,
  style,
  onChange,
  children,
}: {
  track: Track;
  style: TrackStyle;
  onChange(change: TrackStyleChange): void;
  children?: React.ReactNode;
}) {
  const { name } = TRACKS[track];
  const lower = name.toLowerCase();

  return (
    <div className="rounded-xl bg-inset/60">
      <Row label="Size" description="Type a number or use − and +.">
        <NumberInput
          aria-label={`${name} size in pixels`}
          value={style.size}
          min={SUBTITLE_SIZE.min}
          max={SUBTITLE_SIZE.max}
          onValueChange={(size) => onChange({ size })}
        />
        <span className="text-[13px] text-text-3">px</span>
      </Row>
      <Row label="Font">
        <Select value={style.font} onValueChange={(font) => onChange({ font: font as SubtitleFont })}>
          <SelectTrigger aria-label={`${name} font`} className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SUBTITLE_FONTS.map((font) => (
              <SelectItem key={font} value={font} style={{ fontFamily: `var(--font-${font})` }}>
                {FONT_LABELS[font]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Toggle
          aria-label={`${name} bold`}
          pressed={style.bold}
          onPressedChange={(bold) => onChange({ bold })}
          className="w-8 px-0 font-extrabold"
        >
          B
        </Toggle>
      </Row>
      <Row label="Text colour">
        <Colour label={`${lower} text`} value={style.colour} onChange={(colour) => onChange({ colour })} />
      </Row>
      {children}
      <Row label="Background" description="Colour and opacity behind the line.">
        <Colour
          label={`${lower} background`}
          value={style.background}
          onChange={(background) => onChange({ background })}
        />
        <OpacitySlider
          label={`${name} background opacity`}
          value={style.background_opacity}
          onChange={(background_opacity) => onChange({ background_opacity })}
        />
      </Row>
      <Row label="Outline" description="Keeps text readable on a light picture.">
        <ToggleGroup
          type="single"
          aria-label={`${name} outline`}
          value={style.outline}
          onValueChange={(outline) => outline && onChange({ outline: outline as SubtitleOutline })}
        >
          {OUTLINES.map(({ value, label }) => (
            <ToggleGroupItem key={value} value={value}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Row>
      {style.outline !== "none" && (
        <Row label={style.outline === "shadow" ? "Shadow colour" : "Outline colour"} description="Colour and opacity.">
          <Colour
            label={`${lower} ${style.outline}`}
            value={style.outline_colour}
            onChange={(outline_colour) => onChange({ outline_colour })}
          />
          <OpacitySlider
            label={`${name} ${style.outline} opacity`}
            value={style.outline_opacity}
            onChange={(outline_opacity) => onChange({ outline_opacity })}
          />
        </Row>
      )}
    </div>
  );
}

export default function SubtitleStyleSettings() {
  const preferences = usePreferences();
  const { subtitle_style: styles, word_colours: colours, transcript_size: transcriptSize } = preferences;
  const { mutate: save } = useUpdatePreferences();

  return (
    <section aria-labelledby="subtitles-title" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 id="subtitles-title" className="text-xl font-bold">
          Subtitles
        </h2>
        <p className="text-[13px] text-text-3">How the subtitle lines on the video look.</p>
      </div>

      <Accordion type="multiple" className="gap-2 overflow-visible rounded-none border-0">
        {(["original", "translation"] as const).map((track) => (
          <AccordionItem key={track} value={track} className="rounded-xl border-0 bg-raised data-open:bg-raised">
            <div className="flex items-center pr-3">
              <AccordionTrigger className="gap-3 hover:no-underline">
                <span className="flex flex-col gap-0.5">
                  <b className="text-sm font-semibold">{TRACKS[track].title}</b>
                  <span className="text-[13px] font-normal text-text-3">{styleSummary(styles[track])}</span>
                </span>
              </AccordionTrigger>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Reset ${track} style`}
                disabled={sameStyle(styles[track], DEFAULT_PREFERENCES.subtitle_style[track])}
                onClick={() => save({ subtitle_style: { [track]: DEFAULT_PREFERENCES.subtitle_style[track] } })}
                className="text-accent-text"
              >
                Reset
              </Button>
            </div>
            <AccordionContent className="px-2 pb-2">
              <TrackStyleFields
                track={track}
                style={styles[track]}
                onChange={(change) => save({ subtitle_style: { [track]: change } })}
              >
                {track === "original" && (
                  <WordInkRow
                    style={styles.original}
                    onChange={(change) => save({ subtitle_style: { original: change } })}
                  />
                )}
              </TrackStyleFields>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <section aria-labelledby="transcript-title" className="flex flex-col gap-2">
        <h3 id="transcript-title" className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
          Transcript
        </h3>
        <div className="rounded-xl bg-raised">
          <Row label="Text size" description="Lines in the transcript sidebar. Also in the player settings panel.">
            <TranscriptSizeControl value={transcriptSize} onChange={(size) => save({ transcript_size: size })} />
          </Row>
        </div>
      </section>

      <section aria-labelledby="playback-title" className="flex flex-col gap-2">
        <h3 id="playback-title" className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
          Playback
        </h3>
        <div className="rounded-xl bg-raised">
          <Row label="Pause while reading subtitles" description="Pauses while the pointer is over the subtitles.">
            <Switch
              aria-label="Pause while reading subtitles"
              checked={preferences.pause_while_reading}
              onCheckedChange={(pause_while_reading) => save({ pause_while_reading })}
            />
          </Row>
          <Row label="Resume when the pointer leaves" description="Plays on as soon as you move away.">
            <Switch
              aria-label="Resume when the pointer leaves"
              checked={preferences.resume_on_leave}
              disabled={!preferences.pause_while_reading}
              onCheckedChange={(resume_on_leave) => save({ resume_on_leave })}
            />
          </Row>
          <Row
            label="Hide controls when idle"
            description="Controls fade after 3 seconds without movement. Subtitles stay."
          >
            <Switch
              aria-label="Hide controls when idle"
              checked={preferences.hide_controls_when_idle}
              onCheckedChange={(hide_controls_when_idle) => save({ hide_controls_when_idle })}
            />
          </Row>
          <Row label="When a line ends" description="Keep playing, pause, or repeat the line.">
            <Select value={preferences.line_end} onValueChange={(line_end) => save({ line_end: line_end as LineEnd })}>
              <SelectTrigger aria-label="When a line ends" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LINE_END_OPTIONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
        </div>
      </section>

      <div
        data-testid="subtitle-preview"
        aria-hidden="true"
        className="flex flex-col items-center gap-1.5 rounded-xl bg-inset px-4 py-6 text-center"
      >
        <Preview style={styles.original}>
          Das sollte man <Chip status="learning" colours={colours} style={styles.original}>unbedingt</Chip>{" "}
          <Chip status="unknown" colours={colours} style={styles.original}>probieren</Chip>.
        </Preview>
        <Preview style={styles.translation}>You should definitely try that.</Preview>
      </div>
    </section>
  );
}

function Preview({ style, children }: { style: TrackStyle; children: React.ReactNode }) {
  return (
    <span className="rounded-md px-3 py-1 leading-normal" style={{ ...subtitleStyle(style), fontSize: `${style.size}px` }}>
      {children}
    </span>
  );
}

function Chip({
  status,
  colours,
  style,
  children,
}: {
  status: WordStatus;
  colours: WordColours;
  style: OriginalTrackStyle;
  children: React.ReactNode;
}) {
  const colour = colours[status];
  if (!colour.on) return children;
  const chip = SWATCH_COLOURS[colour.swatch].bg;
  const look =
    colours.mode === "background"
      ? {
          background: chip,
          color: wordInk(chip, subtitleSwatchColour(style.word_ink_light).bg, subtitleSwatchColour(style.word_ink_dark).bg),
        }
      : { color: textColour(colour.swatch) };
  return (
    <span data-status={status} className="rounded-xs px-1" style={look}>
      {children}
    </span>
  );
}
