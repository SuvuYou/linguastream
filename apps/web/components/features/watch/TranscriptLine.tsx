import type {
  Line,
  ReadAlongStyle,
  TrackVisibility,
  WordColours,
} from "@linguastream/contracts";
import { Repeat2 } from "lucide-react";
import { Fragment, memo } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { matchRanges, type TextRange } from "@/lib/watch/lines";
import { cn } from "@/lib/utils";
import { transcriptColour } from "@/lib/watch/colours";
import { dimmed, FOCUS_FADE, spokenClass } from "@/lib/watch/read-along";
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

function Piece({ piece, spoken, readAlong }: { piece: Piece; spoken: number; readAlong: ReadAlongStyle }) {
  const { word } = piece;
  const isSpoken = !!word && word.n === spoken;
  const dim = piece.text.trim() !== "" && dimmed(readAlong, spoken, word ? word.n : -1);
  if (!word?.colour && !isSpoken && !dim) return piece.text;
  return (
    <span
      data-spoken={isSpoken ? "" : undefined}
      data-dimmed={dim ? "" : undefined}
      className={cn(word?.colour, isSpoken && spokenClass(readAlong, "transcript"), dim && cn(FOCUS_FADE, "opacity-40"))}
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
  readAlong,
}: {
  text: string;
  spans: readonly WordSpan[];
  query: string;
  spoken: number;
  readAlong: ReadAlongStyle;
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
          <Piece key={j} piece={piece} spoken={spoken} readAlong={readAlong} />
        ))}
      </mark>
    ) : (
      <Fragment key={k}>
        {run.map((piece, j) => (
          <Piece key={j} piece={piece} spoken={spoken} readAlong={readAlong} />
        ))}
      </Fragment>
    ),
  );
}

const BLURRED =
  "blur-[5px] transition-[filter] duration-150 group-hover/line:blur-none group-focus-visible/line:blur-none motion-reduce:transition-none";

function loopCorners(mark: "A" | "B" | "AB" | null) {
  if (mark === "AB") return "rounded-lg";
  if (mark === "A") return "rounded-b-none";
  if (mark === "B") return "rounded-t-none";
  return "rounded-none";
}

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
  readAlong = "underline",
  loopMark = null,
  inLoop = false,
  loopLabel,
  onLoop,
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
  readAlong?: ReadAlongStyle;
  loopMark?: "A" | "B" | "AB" | null;
  inLoop?: boolean;
  loopLabel?: string;
  onLoop?(line: Line): void;
  onSeek(ms: number): void;
  setRef(index: number, element: HTMLButtonElement | null): void;
}) {
  const showOriginal = originalVisibility !== "hide";
  const showTranslation =
    !!line.translation && translationVisibility !== "hide";

  return (
    <div
      data-in-loop={inLoop || undefined}
      className={cn(
        "group/row relative rounded-lg",
        inLoop && "bg-primary/10",
        inLoop && loopCorners(loopMark),
        state === "current" && "bg-cur-row",
      )}
    >
      <Button
        variant="ghost"
        ref={(element: HTMLButtonElement | null) => setRef(line.index, element)}
        onClick={() => onSeek(line.start_ms)}
        aria-current={state === "current" ? "true" : undefined}
        className={cn(
          "group/line h-auto w-full flex-col items-stretch justify-start gap-1 rounded-lg py-2.5 pr-3 pl-7 text-left font-normal whitespace-normal text-foreground transition-colors hover:bg-raised hover:text-foreground focus-visible:-outline-offset-2",
          inLoop && loopCorners(loopMark),
          state === "current" && "hover:bg-transparent",
        )}
      >
        {loopMark && (
          <span
            className={cn(
              "pointer-events-none absolute top-2.5 left-1.5 flex flex-col gap-0.5 transition-opacity motion-reduce:transition-none",
              onLoop && "group-focus-within/row:opacity-0 group-hover/row:opacity-0",
            )}
          >
            {[...loopMark].map((mark) => (
              <span
                key={mark}
                className="flex size-4 items-center justify-center rounded-[5px] bg-primary text-[10px] font-bold text-primary-foreground"
              >
                <span aria-hidden="true">{mark}</span>
                <span className="sr-only">{mark === "A" ? "Loop start" : "Loop end"}</span>
              </span>
            ))}
          </span>
        )}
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
            <MarkedText text={line.text} spans={wordSpans(line, statuses, colours)} query={query} spoken={spoken} readAlong={readAlong} />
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
            <MarkedText text={line.translation!} spans={[]} query={query} spoken={-1} readAlong={readAlong} />
          </span>
        )}
        {!showOriginal && !showTranslation && (
          <span className="text-[length:var(--transcript-text,13px)] text-text-3 italic">Hidden</span>
        )}
      </Button>
      {onLoop && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={loopLabel ?? "Loop"}
              onClick={() => onLoop(line)}
              className="pointer-events-none absolute top-2 left-0.5 size-[22px] rounded-md bg-popup text-accent-text opacity-0 shadow-float transition-opacity group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 group-hover/row:pointer-events-auto group-hover/row:opacity-100 hover:bg-raised-2 hover:text-accent-text motion-reduce:transition-none"
            >
              <Repeat2 className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">{loopLabel ?? "Loop"}</TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

export default memo(TranscriptLine);
