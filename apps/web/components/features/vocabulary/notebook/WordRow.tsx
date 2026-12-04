import type { NotebookWord, WordStatus } from "@linguastream/contracts";
import { Link2, Pencil, Play } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { markedPieces } from "@/lib/search/marks";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/watch/lines";
import { STATUS_LABELS } from "@/lib/watch/words";
import { STATUS_DOT, STATUS_TEXT } from "./status";
import StatusItems from "./StatusItems";

function Sentence({ latest }: { latest: NonNullable<NotebookWord["latest"]> }) {
  return (
    <span lang="de">
      {markedPieces(latest.sentence, latest.marks).map((piece, k) =>
        piece.marked ? (
          <b key={k} className="font-bold text-accent-text">
            {piece.text}
          </b>
        ) : (
          <Fragment key={k}>{piece.text}</Fragment>
        ),
      )}
    </span>
  );
}

function SavedPlace({ word }: { word: NotebookWord }) {
  const latest = word.latest;
  if (!latest) return <span className="text-sm text-text-3">Not saved from a video yet.</span>;
  return (
    <>
      <span className="text-sm leading-normal text-text-2">
        <Sentence latest={latest} />
      </span>
      <span className="flex flex-wrap items-center gap-2.5 text-xs text-text-3">
        {latest.video_id ? (
          <Link
            href={`/watch/${latest.video_id}?t=${latest.start_ms}`}
            aria-label={`Open ${latest.video_title} at ${formatTime(latest.start_ms)}`}
            className="flex items-center gap-1 font-mono text-accent-text hover:underline"
          >
            <Play aria-hidden="true" className="size-2.5 fill-current" />
            {formatTime(latest.start_ms)}
          </Link>
        ) : (
          <span className="font-mono">{formatTime(latest.start_ms)}</span>
        )}
        <span className="truncate">{latest.video_title}</span>
        <Link href={`/dashboard/vocabulary/${word.word_id}/connections`} className="flex items-center gap-1 text-accent-text hover:underline">
          <Link2 aria-hidden="true" className="size-3" />
          {word.connections === 1 ? "1 place" : `${word.connections} places`}
        </Link>
      </span>
    </>
  );
}

export default function WordRow({
  word,
  hideMeanings,
  onEdit,
  selected,
  selectDisabled,
  onSelect,
  onStatus,
}: {
  word: NotebookWord;
  hideMeanings: boolean;
  onEdit(): void;
  selected: boolean;
  selectDisabled: boolean;
  onSelect(selected: boolean): void;
  onStatus(status: WordStatus): void;
}) {
  return (
    <li
      data-word-id={word.word_id}
      data-selected={selected || undefined}
      className="group grid grid-cols-[auto_minmax(0,200px)_minmax(0,1fr)_auto_auto] items-start gap-4 border-b border-border px-2 py-3 data-selected:bg-cur-row max-[700px]:grid-cols-[auto_minmax(0,1fr)_auto]"
    >
      <Checkbox
        aria-label={`Select ${word.lemma}`}
        checked={selected}
        disabled={selectDisabled && !selected}
        onCheckedChange={(checked) => onSelect(checked === true)}
        className="mt-1"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Status of ${word.lemma}: ${STATUS_LABELS[word.status]}`}
                className="-m-1.5 shrink-0"
              >
                <span aria-hidden="true" className={cn("size-2 rounded-full", STATUS_DOT[word.status])} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <StatusItems current={word.status} onPick={onStatus} />
            </DropdownMenuContent>
          </DropdownMenu>
          <b lang="de" className={cn("truncate", STATUS_TEXT[word.status])}>
            {word.lemma}
          </b>
        </span>
        {word.gloss && (
          <span
            className={cn(
              "pl-4 text-[13px] text-text-2 transition-[filter]",
              hideMeanings && "blur-sm group-focus-within:blur-none group-hover:blur-none",
            )}
          >
            {word.gloss}
            {word.gloss_own && <span className="text-text-3"> · yours</span>}
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-1 max-[700px]:col-span-2 max-[700px]:col-start-2 max-[700px]:row-start-2">
        <SavedPlace word={word} />
      </span>
      <span className="pt-0.5 font-mono text-xs text-text-3 tabular-nums max-[700px]:hidden" title="Frequency rank">
        {word.rank ? `#${word.rank}` : "—"}
      </span>
      <Button variant="ghost" size="sm" onClick={onEdit} aria-label={`Edit ${word.lemma}`} className="max-[700px]:col-start-3 max-[700px]:row-start-1">
        <Pencil aria-hidden="true" className="size-3.5" />
        Edit
      </Button>
    </li>
  );
}
