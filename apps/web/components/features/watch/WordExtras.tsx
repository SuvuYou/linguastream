"use client";

import type { EntryEtymology, EntryRelations, RelatedTerm } from "@linguastream/contracts";
import { Fragment, useState } from "react";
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
        entries.map((entry, i) => (
          <div key={i} className="flex flex-col gap-4">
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

function Part({ label, word, gloss, whole, language }: { label: string; word: string; gloss: string | null; whole?: boolean; language: string }) {
  return (
    <div
      className={`flex min-w-[104px] flex-col gap-0.5 rounded-xl px-3 py-2.5 ${whole ? "bg-cur-row ring-1 ring-[var(--a45)]" : "bg-raised"}`}
    >
      <span className="text-[11px] text-text-3">{label}</span>
      <b lang={language} className="text-lg font-semibold">
        {word}
      </b>
      {gloss && <span className="text-[13px] text-text-2">{gloss}</span>}
    </div>
  );
}

function Op({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="self-center text-lg text-text-3">
      {children}
    </span>
  );
}

function Construction({ entry, language }: { entry: EntryEtymology; language: string }) {
  const name = entry.parts.map((part) => part.word).join(" + ");
  return (
    <div role="group" aria-label={`${name} = ${entry.word}`} className="flex flex-wrap items-stretch gap-2">
      {entry.parts.map((part, i) => (
        <Fragment key={`${part.word}-${i}`}>
          {i > 0 && <Op>+</Op>}
          <Part label={part.kind === "word" ? (part.pos ?? "word") : part.kind} word={part.word} gloss={part.gloss} language={language} />
        </Fragment>
      ))}
      <Op>=</Op>
      <Part label={entry.pos} word={entry.word} gloss={entry.gloss} whole language={language} />
    </div>
  );
}

function NoConstruction({ lemma, language }: { lemma: string; language: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-raised px-5 py-4 text-sm leading-normal text-text-2">
      <b className="text-[15px] text-foreground">No word construction known</b>
      <span>
        “<span lang={language}>{lemma}</span>” isn’t built from smaller words in the dictionary. Compounds and words with a
        prefix, like <span lang={language}>Hausboot</span> or <span lang={language}>anfangen</span>, show their parts here.
      </span>
    </div>
  );
}

export function EtymologyTab({ language, lemma, active }: { language: string; lemma: string; active: boolean }) {
  const query = useWordEtymology(language, lemma, active);
  if (query.isError) return <Failed onRetry={() => void query.refetch()} />;
  if (!query.data) return <Loading />;
  const entries = query.data.entries;
  if (entries.length === 0) return <NoConstruction lemma={lemma} language={language} />;
  return (
    <div className="flex min-h-full flex-col gap-5">
      {entries.map((entry, i) => (
        <section key={i} aria-label="Word construction" className="flex flex-col gap-2">
          <h4 className="px-1 text-xs font-semibold text-text-3">
            Word construction
            {entries.length > 1 && (
              <>
                {" · "}
                <span lang={language}>{entry.word}</span> {entry.pos}
              </>
            )}
          </h4>
          <Construction entry={entry} language={language} />
          {entry.source === "split" && <p className="px-1 text-xs text-text-3">By its separable prefix</p>}
        </section>
      ))}
      <Source />
    </div>
  );
}
