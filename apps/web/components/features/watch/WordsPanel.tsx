"use client";

import {
  coverageGroup,
  coverageOf,
  knownPercent,
  rankBands,
  type CoverageGroup,
  type PackWord,
  type WordColours,
} from "@linguastream/contracts";
import { ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import WordHoverTip from "./WordHoverTip";
import { cn } from "@/lib/utils";
import { subtitleColour } from "@/lib/watch/colours";
import { suggestedWords } from "@/lib/watch/suggested";

const GROUPS: { group: CoverageGroup; label: string; bar: string }[] = [
  { group: "known", label: "Known", bar: "bg-known" },
  { group: "learning", label: "Learning", bar: "bg-learning" },
  { group: "unknown", label: "Unknown", bar: "bg-unknown" },
];

const USES = [
  { label: "Used 10+ times", min: 10 },
  { label: "Used 3–9 times", min: 3 },
  { label: "Used 1–2 times", min: 1 },
];

const thousands = (n: number) => n.toLocaleString("en-US").replace(/,/g, " ");

function bandTitle(from: number | null, to: number | null) {
  if (from === null) return "Not in the frequency list";
  return to === null ? `Rank ${thousands(from)}+` : `Rank ${thousands(from)} – ${thousands(to)}`;
}

function distinct(words: readonly PackWord[]) {
  const counts = { known: 0, learning: 0, unknown: 0 };
  for (const word of words) counts[coverageGroup(word.status)]++;
  return counts;
}

function StatusBar({ counts, className }: { counts: Record<CoverageGroup, number>; className: string }) {
  const total = counts.known + counts.learning + counts.unknown;
  return (
    <span aria-hidden="true" className={cn("flex gap-0.5 overflow-hidden", className)}>
      {GROUPS.map(({ group, bar }) =>
        counts[group] > 0 ? <span key={group} className={bar} style={{ width: `${(counts[group] / total) * 100}%` }} /> : null,
      )}
    </span>
  );
}

function Coverage({ words }: { words: readonly PackWord[] }) {
  const uses = coverageOf(words);
  const counts = distinct(words);
  return (
    <section aria-label="Coverage" className="flex flex-col gap-2 px-1">
      <p className="flex items-baseline gap-2">
        <b className="font-mono text-[26px] leading-none tabular-nums">{knownPercent(uses) ?? 0}%</b>
        <span className="text-[13px] text-text-3">of the words in this video you know</span>
      </p>
      <StatusBar counts={uses} className="h-2 rounded-xs" />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-2">
        {GROUPS.map(({ group, label, bar }) => (
          <span key={group} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-2 rounded-[2px]", bar)} />
            {label} <span className="font-mono tabular-nums">{counts[group]}</span>
          </span>
        ))}
      </p>
    </section>
  );
}

function WordChip({
  word,
  language,
  colours,
  tips,
  onOpen,
  count = false,
}: {
  word: PackWord;
  language: string;
  colours: WordColours;
  tips: ReadonlyMap<string, string> | undefined;
  onOpen(lemma: string, element: HTMLElement): void;
  count?: boolean;
}) {
  const colour = subtitleColour(word.status, colours);
  const chip = colour !== undefined && colours.mode === "background";
  return (
    <WordHoverTip word={word.lemma} text={tips?.get(word.lemma)} language={language}>
      <Button
        variant="ghost"
        size="xs"
        lang={language}
        data-lemma={word.lemma}
        aria-label={count ? `${word.lemma}, used ${word.count === 1 ? "once" : `${word.count} times`}` : undefined}
        onClick={(event) => onOpen(word.lemma, event.currentTarget)}
        className={cn(
          "h-auto rounded-xs px-1 text-sm font-semibold text-foreground transition-[background-color,filter,box-shadow] hover:text-foreground hover:ring-1 hover:ring-text-3",
          chip ? cn(colour, "hover:brightness-125") : cn(colour, "hover:bg-raised-2"),
        )}
      >
        {word.lemma}
        {count && <span className="font-mono text-[11px] font-normal opacity-70">×{word.count}</span>}
      </Button>
    </WordHoverTip>
  );
}

function Suggested({
  words,
  language,
  colours,
  tips,
  onOpen,
}: {
  words: readonly PackWord[];
  language: string;
  colours: WordColours;
  tips: ReadonlyMap<string, string> | undefined;
  onOpen(lemma: string, element: HTMLElement): void;
}) {
  const suggested = useMemo(() => suggestedWords(words), [words]);
  if (suggested.length === 0) return null;
  return (
    <section aria-label="Suggested words" className="flex flex-col gap-1.5 px-1">
      <h3 className="text-[13px] font-semibold">Suggested</h3>
      <p className="text-xs text-text-3">Common words you don&apos;t know yet, most used in this video first.</p>
      <ul className="flex flex-wrap gap-x-1.5 gap-y-1">
        {suggested.map((word) => (
          <li key={word.lemma}>
            <WordChip word={word} language={language} colours={colours} tips={tips} onOpen={onOpen} count />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Band({
  title,
  words,
  language,
  colours,
  tips,
  onOpen,
}: {
  title: string;
  words: readonly PackWord[];
  language: string;
  colours: WordColours;
  tips: ReadonlyMap<string, string> | undefined;
  onOpen(lemma: string, element: HTMLElement): void;
}) {
  const [open, setOpen] = useState(false);
  const groups = USES.map((use, k) => ({
    label: use.label,
    words: words.filter((w) => w.count >= use.min && (k === 0 || w.count < USES[k - 1]!.min)),
  })).filter((group) => group.words.length > 0);
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <Button
        variant="ghost"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid h-auto min-h-10 w-full grid-cols-[16px_minmax(0,1fr)_56px] items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-foreground hover:text-foreground aria-expanded:bg-transparent aria-expanded:text-foreground aria-expanded:hover:bg-raised"
      >
        <ChevronRight
          aria-hidden="true"
          className={cn("size-4 text-text-3 transition-transform motion-reduce:transition-none", open && "rotate-90")}
        />
        <span className="text-[13px] font-semibold">{title}</span>
        <StatusBar counts={distinct(words)} className="h-1.5 rounded-full bg-raised-2" />
      </Button>
      {open && (
        <div className="flex flex-col gap-2.5 pr-2 pb-1.5 pl-[34px]">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col gap-1.5">
              <h4 className="text-[11px] font-semibold tracking-wide text-text-3">{group.label}</h4>
              <ul className="flex flex-wrap gap-x-1.5 gap-y-1">
                {group.words.map((word) => (
                  <li key={word.lemma}>
                    <WordChip word={word} language={language} colours={colours} tips={tips} onOpen={onOpen} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default function WordsPanel({
  tabs,
  words,
  language,
  colours,
  tips,
  onOpen,
}: {
  tabs: React.ReactNode;
  words: readonly PackWord[];
  language: string;
  colours: WordColours;
  tips?: ReadonlyMap<string, string>;
  onOpen(lemma: string, element: HTMLElement): void;
}) {
  const bands = useMemo(() => rankBands(words), [words]);
  return (
    <aside
      aria-label="Words"
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-panel @max-[600px]:rounded-none"
    >
      <div className="flex items-center gap-1 px-2.5 pt-2.5 pb-2">{tabs}</div>
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-3.5 pt-0.5 pb-4 [scrollbar-color:var(--raised-2)_transparent] [scrollbar-width:thin]">
        <Suggested words={words} language={language} colours={colours} tips={tips} onOpen={onOpen} />
        <Coverage words={words} />
        <div className="h-px bg-border" />
        {bands.map((band) => (
          <Band
            key={band.from ?? "unranked"}
            title={bandTitle(band.from, band.to)}
            words={band.words}
            language={language}
            colours={colours}
            tips={tips}
            onOpen={onOpen}
          />
        ))}
      </div>
    </aside>
  );
}
