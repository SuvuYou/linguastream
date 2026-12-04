"use client";

import type {
  DictionaryEntry,
  SensePick,
  SetWordSense,
  WordLookup,
  WordPhrase,
  WordSplit,
  WordStatus,
} from "@linguastream/contracts";
import { USAGE_TAG_LABELS } from "@linguastream/contracts";
import { ChevronLeft, Pencil, X } from "lucide-react";
import { Tabs } from "radix-ui";
import { useState } from "react";
import SavedFrom from "@/components/features/vocabulary/SavedFrom";
import WordEditForm from "@/components/features/vocabulary/WordEditForm";
import UsesInVideo from "./UsesInVideo";
import FormsTab from "./FormsTab";
import UsageTip from "./UsageTip";
import { EtymologyTab, RelationsTab } from "./WordExtras";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUpdateVocabularyWord } from "@/hooks/useVocabulary";
import { editableSense, personalTranslation, senseRefFor, senseTranslation } from "@/lib/vocabulary/personal";
import { formsView } from "@/lib/watch/forms";
import { useSearchOverlay } from "@/lib/search/overlay-store";
import { describeMorph, flagName, genderName } from "@/lib/watch/grammar";
import { firstIpa, syllabified } from "@/lib/watch/headword";
import { contextGloss, isPicked } from "@/lib/watch/sense";
import SaveWordButton, { savedPlaces } from "./SaveWordButton";
import StatusPicker from "./StatusPicker";
import { Rank } from "./WordPopup";

function Badge({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span className={`rounded-[calc(7px*var(--r))] bg-raised-2 px-2 py-1 text-xs ${accent ? "text-accent-text" : ""}`}>
      {children}
    </span>
  );
}

function FoundAsOne({ split, language }: { split: WordSplit; language: string }) {
  const mark = "rounded-xs bg-primary px-1 font-semibold text-primary-foreground";
  return (
    <p className="flex flex-wrap items-center gap-2 rounded-xl bg-raised px-3 py-2.5 text-[13px]">
      <span className="text-text-3">Found as one verb:</span>
      <span lang={language} className={mark}>
        {split.verb}
      </span>
      <span className="text-text-3">…</span>
      <span lang={language} className={mark}>
        {split.particle}
      </span>
      <span className="text-text-3">=</span>
      <span>
        <span lang={language}>{split.base}</span> <span className="text-text-3">(verb)</span> +{" "}
        <span lang={language}>{split.prefix}</span> <span className="text-text-3">(prefix)</span>
      </span>
    </p>
  );
}

function PartOfPhrase({ phrase, language }: { phrase: WordPhrase; language: string }) {
  const { setQuery, setScope, setOpen } = useSearchOverlay();
  const mark = "rounded-xs bg-primary px-1 font-semibold text-primary-foreground";
  return (
    <div className="flex flex-col gap-1.5 rounded-xl bg-raised px-3 py-2.5 text-[13px]">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-text-3">Part of the phrase</span>
        <b lang={language}>{phrase.text}</b>
        {phrase.gloss && <span lang={phrase.gloss_language ?? undefined}>— {phrase.gloss}</span>}
      </p>
      <p className="flex flex-wrap items-center gap-2">
        <span className="text-text-3">Here:</span>
        {phrase.words.map((word, k) => (
          <span key={`${word.line_index}-${word.i}`} className="flex items-center gap-2">
            {k > 0 && <span className="text-text-3">…</span>}
            <span lang={language} className={mark}>
              {word.text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "")}
            </span>
          </span>
        ))}
      </p>
      <Button
        variant="link"
        className="h-auto self-start p-0 text-[13px] text-accent-text"
        onClick={() => {
          setScope("original");
          setQuery(phrase.text);
          setOpen(true);
        }}
      >
        Find in your library
      </Button>
    </div>
  );
}

function Badges({ lookup }: { lookup: WordLookup }) {
  const entry = lookup.entries[0];
  const pos = entry?.pos ?? lookup.ai?.pos;
  const gender = genderName(entry?.gender ?? lookup.ai?.gender ?? null);
  const here = describeMorph(lookup.word.morph);
  return (
    <div className="flex flex-wrap gap-1.5">
      {pos && <Badge>{pos}</Badge>}
      {gender && <Badge>{gender}</Badge>}
      {entry?.plural && (
        <Badge>
          plural <span lang={lookup.language}>{entry.plural}</span>
        </Badge>
      )}
      {entry?.flags.map((flag) => <Badge key={flag}>{flagName(flag)}</Badge>)}
      {here && <Badge accent>here: {here}</Badge>}
    </div>
  );
}

function MeaningLine({ lookup, pick, onEdit }: { lookup: WordLookup; pick: SensePick | null; onEdit(): void }) {
  const yours = personalTranslation(lookup.personal, senseRefFor(lookup.entries, pick), lookup.entries);
  const inContext = contextGloss(lookup, pick);
  const text = yours?.text ?? inContext ?? lookup.gloss ?? lookup.ai?.gloss ?? null;
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex flex-wrap items-baseline gap-2 text-base">
        {text && (
          <span
            lang={
              yours
                ? lookup.native_language
                : inContext
                  ? pick?.gloss
                    ? lookup.native_language
                    : "en"
                  : (lookup.gloss_language ?? undefined)
            }
          >
            {text}
          </span>
        )}
        {yours ? (
          <span className="text-xs text-text-3">your translation</span>
        ) : (
          inContext && <span className="text-xs text-accent-text">in this sentence</span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Edit your translation and note"
          onClick={onEdit}
          className="ml-auto self-center text-text-3"
        >
          <Pencil className="size-4" />
        </Button>
      </p>
      {lookup.personal?.note && (
        <p className="rounded-lg bg-raised px-3 py-2 text-[13px] whitespace-pre-line text-text-2">{lookup.personal.note}</p>
      )}
    </div>
  );
}

interface SenseChoice {
  pick: SensePick | null;
  choosing: boolean;
  onChoose(choice: SetWordSense): void;
}

function Meanings({ lookup, choice }: { lookup: WordLookup; choice: SenseChoice }) {
  const personal = lookup.personal;
  if (lookup.entries.length === 0 && lookup.ai?.gloss)
    return (
      <div className="flex flex-col gap-1 rounded-lg bg-raised px-4 py-3">
        <b className="text-base">{lookup.ai.gloss}</b>
        {lookup.ai.parts.length > 1 && (
          <span lang={lookup.language} className="text-[13px] text-text-2">
            {lookup.ai.parts.join(" + ")}
          </span>
        )}
        <span className="text-xs text-text-3">Not in the dictionary; written by AI.</span>
      </div>
    );
  if (lookup.entries.length === 0)
    return <p className="text-sm text-text-3">No dictionary entry for this word yet.</p>;
  const several = lookup.entries.length > 1;
  return lookup.entries.map((entry, n) => (
    <EntrySenses
      key={n}
      entry={entry}
      heading={several}
      language={lookup.language}
      choice={choice}
      yours={(i) =>
        senseTranslation(personal, { entry_word: entry.word, entry_pos: entry.pos, sense_index: i }, lookup.entries)?.text ??
        null
      }
    />
  ));
}

function EntrySenses({
  entry,
  heading,
  language,
  choice,
  yours,
}: {
  entry: DictionaryEntry;
  heading: boolean;
  language: string;
  choice: SenseChoice;
  yours(index: number): string | null;
}) {
  const multiple = choice.pick !== null && choice.pick.source !== "single";
  return (
    <section className="flex flex-col gap-2" aria-label={`${entry.word}, ${entry.pos}`}>
      {heading && (
        <h3 className="px-1 pt-1 text-xs font-semibold tracking-wide text-text-3">
          <span lang={language}>{entry.word}</span> · {entry.pos}
        </h3>
      )}
      <ol className="flex flex-col gap-2">
        {entry.senses.map((sense, i) => {
          const here = isPicked(choice.pick, entry.word, entry.pos, i);
          const tags = sense.tags.filter((tag) => !Object.hasOwn(USAGE_TAG_LABELS, tag));
          return (
          <li
            key={i}
            className={`flex flex-col gap-1 rounded-lg px-4 py-3 ${here && multiple ? "bg-[var(--cur-row)] ring-1 ring-[var(--a45)]" : "bg-raised"}`}
          >
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-xs text-text-3">{i + 1}</span>
              <b className="text-base">{sense.gloss}</b>
              {here && multiple ? (
                <span className="ml-auto shrink-0 rounded-xs bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  In this sentence
                </span>
              ) : (
                choice.pick !== null &&
                choice.pick.source !== "single" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={choice.choosing}
                    onClick={() => choice.onChoose({ entry_word: entry.word, entry_pos: entry.pos, sense_index: i })}
                    className="ml-auto h-7 shrink-0 px-2 text-xs text-text-3"
                  >
                    This one
                  </Button>
                )
              )}
            </span>
            {tags.length > 0 && <span className="text-[13px] text-text-2">{tags.join(", ")}</span>}
            {here && <UsageTip language={language} sense={{ entry_word: entry.word, entry_pos: entry.pos, sense_index: i }} />}
            {yours(i) && (
              <span className="text-sm">
                {yours(i)} <span className="text-xs text-text-3">your translation</span>
              </span>
            )}
            {sense.example && (
              <span className="text-sm leading-[1.45]">
                <span lang={language}>{sense.example}</span>
                {sense.example_en && <span className="text-text-3"> — {sense.example_en}</span>}
              </span>
            )}
          </li>
          );
        })}
      </ol>
    </section>
  );
}

const TAB =
  "h-[38px] px-2 text-[13px] whitespace-nowrap text-text-3 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_-2px_0_var(--primary)]";

export default function WordDetails({
  lemma,
  status,
  lookup,
  isError,
  onStatusChange,
  onSave,
  saving,
  sense,
  videoId,
  onSeek,
  onClose,
  backLabel = "Transcript",
}: {
  lemma: string;
  status: WordStatus | null;
  lookup: WordLookup | undefined;
  isError: boolean;
  onStatusChange(status: WordStatus): void;
  onSave(): void;
  saving: boolean;
  sense: SenseChoice;
  videoId: string;
  onSeek(ms: number): void;
  onClose(): void;
  backLabel?: string;
}) {
  const places = savedPlaces(lookup);
  const [editing, setEditing] = useState(false);
  const update = useUpdateVocabularyWord();
  const personal = lookup?.personal ?? null;
  const forms = lookup ? formsView(lookup) : null;
  const [tab, setTab] = useState("meanings");
  const entries = lookup?.entries ?? [];
  const extrasLemma = lookup?.lemma && entries.length > 0 ? lookup.lemma : null;
  const shown = syllabified(lemma, entries);
  const ipa = firstIpa(entries);
  return (
    <aside
      aria-label="Word details"
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-panel @max-[600px]:rounded-none"
    >
      <div className="flex items-center gap-1 px-2.5 pt-2.5 pb-2 text-[13px]">
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1 pr-2.5 pl-1.5">
          <ChevronLeft className="size-[18px]" /> {backLabel}
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Close details" onClick={onClose} className="ml-auto">
          <X className="size-[18px]" />
        </Button>
      </div>
      <div className="flex flex-col gap-2.5 px-5 pt-2">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 lang={lookup?.language} aria-label={shown !== lemma ? lemma : undefined} className="text-[30px] leading-tight font-bold">
            {shown}
          </h2>
          {ipa && <span className="font-mono text-[13px] text-text-3">{ipa}</span>}
          {lookup?.rank != null && (
            <span className="ml-auto">
              <Rank rank={lookup.rank} status={status} />
            </span>
          )}
        </div>
        {lookup && <Badges lookup={lookup} />}
        {lookup && personal && !editing && (
          <MeaningLine lookup={lookup} pick={sense.pick} onEdit={() => setEditing(true)} />
        )}
        <StatusPicker value={status} onChange={onStatusChange} />
        {lookup?.split && <FoundAsOne split={lookup.split} language={lookup.language} />}
        {lookup?.phrase && <PartOfPhrase phrase={lookup.phrase} language={lookup.language} />}
      </div>
      {editing && lookup && personal ? (
        <div className="min-h-0 flex-1 overflow-auto p-4 pt-5">
          <WordEditForm
            personal={personal}
            sense={editableSense(lookup.entries, senseRefFor(lookup.entries, sense.pick))}
            dictionaryGloss={lookup.gloss ?? lookup.ai?.gloss ?? null}
            language={lookup.language}
            saving={update.isPending}
            onSave={(body) =>
              update.mutate({ wordId: personal.word_id, body }, { onSuccess: () => setEditing(false) })
            }
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : isError ? (
        <p className="px-5 py-4 text-sm text-text-2">Couldn&apos;t load this word. Close and click it again.</p>
      ) : !lookup ? (
        <div className="flex flex-col gap-2 px-5 py-4" aria-hidden="true">
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      ) : (
        <Tabs.Root value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
          <Tabs.List aria-label="Word detail sections" className="mt-4 flex gap-0.5 overflow-x-auto border-b border-border px-4 text-[13px]">
            <Tabs.Trigger value="meanings" className={TAB}>
              Meanings
            </Tabs.Trigger>
            {forms && (
              <Tabs.Trigger value="forms" className={TAB}>
                Forms
              </Tabs.Trigger>
            )}
            {extrasLemma && (
              <>
                <Tabs.Trigger value="related" className={TAB}>
                  Phrases &amp; related
                </Tabs.Trigger>
                <Tabs.Trigger value="etymology" className={TAB}>
                  Etymology
                </Tabs.Trigger>
              </>
            )}
          </Tabs.List>
          <Tabs.Content value="meanings" className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-4 focus-visible:outline-none">
            <Meanings lookup={lookup} choice={sense} />
            {lookup.lemma && (
              <UsesInVideo videoId={videoId} lemma={lookup.lemma} language={lookup.language} onSeek={onSeek} />
            )}
            {personal && (
              <SavedFrom wordId={personal.word_id} videoId={videoId} language={lookup.language} onSeek={onSeek} />
            )}
          </Tabs.Content>
          {forms && (
            <Tabs.Content value="forms" className="min-h-0 flex-1 overflow-auto p-4 focus-visible:outline-none">
              <FormsTab view={forms} language={lookup.language} />
            </Tabs.Content>
          )}
          {extrasLemma && (
            <>
              <Tabs.Content value="related" className="min-h-0 flex-1 overflow-auto p-4 focus-visible:outline-none">
                <RelationsTab language={lookup.language} lemma={extrasLemma} active={tab === "related"} />
              </Tabs.Content>
              <Tabs.Content value="etymology" className="min-h-0 flex-1 overflow-auto p-4 focus-visible:outline-none">
                <EtymologyTab language={lookup.language} lemma={extrasLemma} active={tab === "etymology"} />
              </Tabs.Content>
            </>
          )}
        </Tabs.Root>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border px-4 py-3 text-sm">
        <SaveWordButton lookup={lookup} saving={saving} onSave={onSave} size="lg" className="flex-[1_1_200px]" />
        {places && <span className="text-[13px] text-text-3">{places}</span>}
      </div>
    </aside>
  );
}
