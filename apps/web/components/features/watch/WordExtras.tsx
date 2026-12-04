"use client";

import type { EntryEtymology, EntryRelations, RelatedTerm } from "@linguastream/contracts";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useWordEtymology, useWordRelations } from "@/hooks/useWordExtras";
import { useSearchOverlay } from "@/lib/search/overlay-store";

export const GROUP_PREVIEW = 24;

const GROUPS = [
  { key: "phrases", label: "Phrases" },
  { key: "synonyms", label: "Synonyms" },
  { key: "antonyms", label: "Antonyms" },
  { key: "related", label: "Related words" },
] as const;

export function Source() {
  return <p className="mt-auto pt-4 text-xs text-text-3">Source: Wiktionary (CC BY-SA)</p>;
}

function Loading() {
  return (
    <div className="flex flex-col gap-2" aria-hidden="true">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-full rounded-lg" />
      <Skeleton className="h-8 w-3/4 rounded-lg" />
    </div>
  );
}

function Failed({ onRetry }: { onRetry(): void }) {
  return (
    <div className="flex items-center gap-3 text-sm text-text-2">
      Couldn&apos;t load this section.
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-text-2">Nothing in the dictionary for this word.</p>;
}

function EntryHeading({ word, pos, show, language }: { word: string; pos: string; show: boolean; language: string }) {
  if (!show) return null;
  return (
    <h3 className="text-[13px] font-semibold text-text-2">
      <span lang={language}>{word}</span> · {pos}
    </h3>
  );
}

function Chip({ term, language }: { term: RelatedTerm; language: string }) {
  const { setQuery, setScope, setOpen } = useSearchOverlay();
  const extra = term.note ?? (term.tags.length > 0 ? term.tags.join(", ") : null);
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => {
        setScope("original");
        setQuery(term.word);
        setOpen(true);
      }}
      aria-label={`Search your library for ${term.word}`}
      className="h-auto min-h-8 max-w-full justify-start py-1 text-left whitespace-normal"
    >
      <span lang={language} className="font-medium">
        {term.word}
      </span>
      {extra && <span className="text-xs text-text-3">· {extra}</span>}
    </Button>
  );
}

function Group({ label, terms, language }: { label: string; terms: RelatedTerm[]; language: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? terms : terms.slice(0, GROUP_PREVIEW);
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <h4 className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">{label}</h4>
      <div className="flex flex-wrap gap-1.5">
        {shown.map((term) => (
          <Chip key={term.word} term={term} language={language} />
        ))}
      </div>
      {terms.length > GROUP_PREVIEW && !all && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll(true)}>
          Show all {terms.length}
        </Button>
      )}
    </section>
  );
}

function hasRelations(entry: EntryRelations) {
  return GROUPS.some(({ key }) => entry[key].length > 0);
}

export function RelationsTab({ language, lemma, active }: { language: string; lemma: string; active: boolean }) {
  const query = useWordRelations(language, lemma, active);
  if (query.isError) return <Failed onRetry={() => void query.refetch()} />;
  if (!query.data) return <Loading />;
  const entries = query.data.entries.filter(hasRelations);
  return (
    <div className="flex min-h-full flex-col gap-5">
      {entries.length === 0 ? (
        <Empty />
      ) : (
        entries.map((entry) => (
          <div key={`${entry.word}-${entry.pos}`} className="flex flex-col gap-4">
            <EntryHeading word={entry.word} pos={entry.pos} show={entries.length > 1} language={language} />
            {GROUPS.filter(({ key }) => entry[key].length > 0).map(({ key, label }) => (
              <Group key={key} label={label} terms={entry[key]} language={language} />
            ))}
          </div>
        ))
      )}
      <Source />
    </div>
  );
}

export function EtymologyTab({ language, lemma, active }: { language: string; lemma: string; active: boolean }) {
  const query = useWordEtymology(language, lemma, active);
  if (query.isError) return <Failed onRetry={() => void query.refetch()} />;
  if (!query.data) return <Loading />;
  const entries = query.data.entries.filter((entry): entry is EntryEtymology & { etymology: string } => !!entry.etymology);
  return (
    <div className="flex min-h-full flex-col gap-5">
      {entries.length === 0 ? (
        <Empty />
      ) : (
        entries.map((entry) => (
          <div key={`${entry.word}-${entry.pos}`} className="flex flex-col gap-2">
            <EntryHeading word={entry.word} pos={entry.pos} show={entries.length > 1} language={language} />
            {entry.etymology.split("\n").map((paragraph, i) => (
              <p key={i} className="text-sm leading-relaxed text-text-2">
                {paragraph}
              </p>
            ))}
          </div>
        ))
      )}
      <Source />
    </div>
  );
}
