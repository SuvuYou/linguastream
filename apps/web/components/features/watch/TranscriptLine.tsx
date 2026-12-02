import type {
  Line,
  TrackVisibility,
  WordStatus,
} from "@linguastream/contracts";
import { Fragment, memo } from "react";
import { matchRanges, type TextRange } from "@/lib/watch/lines";
import { cn } from "@/lib/utils";
import { splitToken, statusOf, type WordStatuses } from "@/lib/watch/words";

const TEXT_STATUS: Partial<Record<WordStatus, string>> = {
  unknown: "text-unknown",
  learning: "text-learning",
};

interface Piece {
  text: string;
  colour?: string;
  matched: boolean;
}

function colourSpans(line: Line, statuses: WordStatuses | undefined) {
  const spans: { start: number; end: number; colour: string }[] = [];
  if (!statuses) return spans;
  let cursor = 0;
  for (const word of line.words) {
    const at = line.text.indexOf(word.text, cursor);
    if (at === -1) continue;
    cursor = at + word.text.length;
    const status = statusOf(statuses, word.lemma);
    const colour = status && TEXT_STATUS[status];
    if (!colour) continue;
    const { before, core } = splitToken(word.text);
    spans.push({ start: at + before.length, end: at + before.length + core.length, colour });
  }
  return spans;
}

function pieces(text: string, spans: ReturnType<typeof colourSpans>, ranges: readonly TextRange[]): Piece[] {
  const cuts = new Set([0, text.length]);
  for (const s of spans) cuts.add(s.start).add(s.end);
  for (const [start, end] of ranges) cuts.add(start).add(end);
  const points = [...cuts].sort((x, y) => x - y);
  const out: Piece[] = [];
  for (let n = 0; n < points.length - 1; n++) {
    const [start, end] = [points[n]!, points[n + 1]!];
    if (start === end) continue;
    out.push({
      text: text.slice(start, end),
      colour: spans.find((s) => s.start <= start && end <= s.end)?.colour,
      matched: ranges.some(([from, to]) => from <= start && end <= to),
    });
  }
  return out;
}

function Piece({ piece }: { piece: Piece }) {
  return piece.colour ? <span className={piece.colour}>{piece.text}</span> : piece.text;
}

function MarkedText({ text, spans, query }: { text: string; spans: ReturnType<typeof colourSpans>; query: string }) {
  const ranges = matchRanges(text, query);
  if (spans.length === 0 && ranges.length === 0) return text;
  const runs: Piece[][] = [];
  for (const piece of pieces(text, spans, ranges)) {
    const last = runs.at(-1);
    if (last && last[0]!.matched === piece.matched) last.push(piece);
    else runs.push([piece]);
  }
  return runs.map((run, n) =>
    run[0]!.matched ? (
      <mark key={n} className="rounded-[calc(4px*var(--r))] bg-foreground/20 font-semibold text-inherit">
        {run.map((piece, k) => (
          <Piece key={k} piece={piece} />
        ))}
      </mark>
    ) : (
      <Fragment key={n}>
        {run.map((piece, k) => (
          <Piece key={k} piece={piece} />
        ))}
      </Fragment>
    ),
  );
}

const BLURRED =
  "blur-[5px] transition-[filter] duration-150 group-hover/line:blur-none group-focus-visible/line:blur-none motion-reduce:transition-none";

function TranscriptLine({
  line,
  state,
  language,
  translationLanguage,
  originalVisibility,
  translationVisibility,
  statuses,
  query,
  onSeek,
  setRef,
}: {
  line: Line;
  state: "past" | "current" | "upcoming";
  language: string;
  translationLanguage: string | null;
  originalVisibility: TrackVisibility;
  translationVisibility: TrackVisibility;
  statuses: WordStatuses | undefined;
  query: string;
  onSeek(ms: number): void;
  setRef(index: number, element: HTMLButtonElement | null): void;
}) {
  const showOriginal = originalVisibility !== "hide";
  const showTranslation =
    !!line.translation && translationVisibility !== "hide";

  return (
    <button
      type="button"
      ref={(element) => setRef(line.index, element)}
      onClick={() => onSeek(line.start_ms)}
      aria-current={state === "current" ? "true" : undefined}
      className={cn(
        "group/line flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        state === "current" && "bg-cur-row hover:bg-cur-row",
      )}
    >
      {showOriginal && (
        <span
          lang={language}
          className={cn(
            "text-[13px] leading-[1.45] font-medium",
            state === "past" && "text-text-3",
            state === "current" && "font-semibold",
            originalVisibility === "blur" && BLURRED,
          )}
        >
          <MarkedText text={line.text} spans={colourSpans(line, statuses)} query={query} />
        </span>
      )}
      {showTranslation && (
        <span
          lang={translationLanguage ?? undefined}
          className={cn(
            "text-[11.5px] leading-[1.4] text-text-3",
            translationVisibility === "blur" && BLURRED,
          )}
        >
          <MarkedText text={line.translation!} spans={[]} query={query} />
        </span>
      )}
      {!showOriginal && !showTranslation && (
        <span className="text-[13px] text-text-3 italic">Hidden</span>
      )}
    </button>
  );
}

export default memo(TranscriptLine);
