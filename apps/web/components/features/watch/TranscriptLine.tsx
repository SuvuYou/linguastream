import type {
  Line,
  TrackVisibility,
  WordColours,
} from "@linguastream/contracts";
import { Fragment, memo } from "react";
import { matchRanges, type TextRange } from "@/lib/watch/lines";
import { cn } from "@/lib/utils";
import { transcriptColour } from "@/lib/watch/colours";
import { statusOf, wordRanges, type WordRange, type WordStatuses } from "@/lib/watch/words";


type WordSpan = WordRange & { colour?: string };

interface Piece {
  text: string;
  word?: WordSpan;
  matched: boolean;
}

function wordSpans(line: Line, statuses: WordStatuses | undefined, colours: WordColours): WordSpan[] {
  return wordRanges(line).map((range) => ({
    ...range,
    colour: transcriptColour(statusOf(statuses, range.lemma), colours),
  }));
}

function pieces(text: string, spans: readonly WordSpan[], ranges: readonly TextRange[]): Piece[] {
  const cuts = new Set([0, text.length]);
  for (const s of spans) cuts.add(s.start).add(s.end);
  for (const [start, end] of ranges) cuts.add(start).add(end);
  const points = [...cuts].sort((x, y) => x - y);
  const out: Piece[] = [];
  for (let k = 0; k < points.length - 1; k++) {
    const [start, end] = [points[k]!, points[k + 1]!];
    if (start === end) continue;
    out.push({
      text: text.slice(start, end),
      word: spans.find((s) => s.start <= start && end <= s.end),
      matched: ranges.some(([from, to]) => from <= start && end <= to),
    });
  }
  return out;
}

const SPOKEN = "underline decoration-[var(--spoken)] decoration-2 underline-offset-[5px] [text-decoration-skip-ink:none]";

function Piece({ piece, spoken }: { piece: Piece; spoken: number }) {
  const { word } = piece;
  if (!word) return piece.text;
  const isSpoken = word.n === spoken;
  if (!word.colour && !isSpoken) return piece.text;
  return (
    <span
      data-spoken={isSpoken ? "" : undefined}
      className={cn(word.colour, isSpoken && SPOKEN)}
    >
      {piece.text}
    </span>
  );
}

function MarkedText({
  text,
  spans,
  query,
  spoken,
}: {
  text: string;
  spans: readonly WordSpan[];
  query: string;
  spoken: number;
}) {
  const ranges = matchRanges(text, query);
  if (spans.length === 0 && ranges.length === 0) return text;
  const runs: Piece[][] = [];
  for (const piece of pieces(text, spans, ranges)) {
    const last = runs.at(-1);
    if (last && last[0]!.matched === piece.matched) last.push(piece);
    else runs.push([piece]);
  }
  return runs.map((run, k) =>
    run[0]!.matched ? (
      <mark key={k} className="rounded-[calc(4px*var(--r))] bg-foreground/20 font-semibold text-inherit">
        {run.map((piece, j) => (
          <Piece key={j} piece={piece} spoken={spoken} />
        ))}
      </mark>
    ) : (
      <Fragment key={k}>
        {run.map((piece, j) => (
          <Piece key={j} piece={piece} spoken={spoken} />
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
  colours,
  query,
  spoken = -1,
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
  colours: WordColours;
  query: string;
  spoken?: number;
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
          data-line={line.index}
          className={cn(
            "text-[length:var(--transcript-text,13px)] leading-[1.45] font-medium",
            state === "past" && "text-text-3",
            state === "current" && "font-semibold",
            originalVisibility === "blur" && BLURRED,
          )}
        >
          <MarkedText text={line.text} spans={wordSpans(line, statuses, colours)} query={query} spoken={spoken} />
        </span>
      )}
      {showTranslation && (
        <span
          lang={translationLanguage ?? undefined}
          className={cn(
            "text-[length:var(--transcript-translation,11.5px)] leading-[1.4] text-text-3",
            translationVisibility === "blur" && BLURRED,
          )}
        >
          <MarkedText text={line.translation!} spans={[]} query={query} spoken={-1} />
        </span>
      )}
      {!showOriginal && !showTranslation && (
        <span className="text-[length:var(--transcript-text,13px)] text-text-3 italic">Hidden</span>
      )}
    </button>
  );
}

export default memo(TranscriptLine);
