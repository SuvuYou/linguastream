"use client";

import type { SavedVideoWord } from "@linguastream/contracts";
import { ArrowRight, Eye, EyeOff, Play } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedWords } from "@/hooks/useWords";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/watch/lines";
import { readTranslationsHidden, writeTranslationsHidden } from "@/lib/watch/saved-translations";

function Sentence({ word, language }: { word: SavedVideoWord; language: string }) {
  let cursor = 0;
  const parts: React.ReactNode[] = [];
  for (const mark of word.marks) {
    parts.push(word.sentence.slice(cursor, mark.start));
    parts.push(
      <b key={mark.start} className="font-semibold text-foreground">
        {word.sentence.slice(mark.start, mark.end)}
      </b>,
    );
    cursor = mark.end;
  }
  parts.push(word.sentence.slice(cursor));
  return (
    <span lang={language} className="text-sm leading-normal text-text-2">
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </span>
  );
}

function Row({
  word,
  translation,
  hidden,
  language,
  onSeek,
}: {
  word: SavedVideoWord;
  translation: string | null;
  hidden: boolean;
  language: string;
  onSeek(ms: number): void;
}) {
  return (
    <li className="group/saved flex flex-col gap-1 rounded-xl bg-raised px-3 py-2.5 focus-within:ring-1 focus-within:ring-ring">
      <span className="flex items-center gap-2">
        <b lang={language} className="text-[15px] font-semibold">
          {word.lemma}
        </b>
        {translation && (
          <span
            data-hidden={hidden || undefined}
            className={cn(
              "min-w-0 truncate text-[13px] text-text-2 transition-[filter] motion-reduce:transition-none",
              hidden && "blur-[5px] group-focus-within/saved:blur-none group-hover/saved:blur-none",
            )}
          >
            {translation}
          </span>
        )}
        <Button
          variant="ghost"
          size="xs"
          onClick={() => onSeek(word.start_ms)}
          aria-label={`Play this moment, ${formatTime(word.start_ms)}`}
          className="ml-auto shrink-0 gap-1 font-mono text-xs text-accent-text"
        >
          <Play aria-hidden="true" className="size-3" />
          {formatTime(word.start_ms)}
        </Button>
      </span>
      <Sentence word={word} language={language} />
    </li>
  );
}

export default function SavedPanel({
  tabs,
  videoId,
  language,
  translations,
  onSeek,
}: {
  tabs: React.ReactNode;
  videoId: string;
  language: string;
  translations: ReadonlyMap<string, string> | undefined;
  onSeek(ms: number): void;
}) {
  const query = useSavedWords(videoId, true);
  const [hidden, setHidden] = useState(readTranslationsHidden);
  const toggle = () => {
    writeTranslationsHidden(!hidden);
    setHidden(!hidden);
  };
  const words = query.data?.words;
  return (
    <aside
      aria-label="Saved"
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-panel @max-[600px]:rounded-none"
    >
      <div className="flex items-center gap-1 px-2.5 pt-2.5 pb-2">{tabs}</div>
      {words && words.length > 0 && (
        <div className="flex items-center gap-2 px-5 pt-1 pb-1.5">
          <b className="text-sm">
            {words.length === 1 ? "1 word saved from this video" : `${words.length} words saved from this video`}
          </b>
          <Button variant="outline" size="sm" aria-pressed={hidden} onClick={toggle} className="ml-auto whitespace-nowrap">
            {hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            {hidden ? "Translations hidden" : "Translations shown"}
          </Button>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-2.5 pt-1.5 pb-2.5">
        {query.isError ? (
          <p className="px-2.5 py-3 text-sm text-text-2">
            Couldn&apos;t load your saved words.{" "}
            <Button variant="link" size="sm" className="h-auto p-0" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </p>
        ) : !words ? (
          <div className="flex flex-col gap-1.5" aria-hidden="true">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : words.length === 0 ? (
          <p className="px-2.5 py-3 text-sm text-text-2">
            No words saved from this video yet. Save a word from its popup and it shows up here.
          </p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {words.map((word) => (
              <Row
                key={word.word_id}
                word={word}
                translation={word.own_translation ?? word.meaning_gloss ?? translations?.get(word.lemma) ?? null}
                hidden={hidden}
                language={language}
                onSeek={onSeek}
              />
            ))}
          </ul>
        )}
      </div>
      <div className="border-t border-border p-2.5">
        <Button asChild variant="secondary" className="w-full">
          <Link href="/dashboard/vocabulary">
            Go to Vocabulary
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </aside>
  );
}
