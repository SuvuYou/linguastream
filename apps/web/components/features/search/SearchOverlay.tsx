"use client";

import type { SearchClip, SearchMatch, SearchWord } from "@linguastream/contracts";
import { Check, ChevronLeft, ChevronRight, Play, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import ClipPlayer from "@/components/features/review/ClipPlayer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrarySearch, useSaveClipWord } from "@/hooks/useLibrarySearch";
import { useShortcuts } from "@/hooks/useShortcuts";
import { coverTint, thumbnailUrl } from "@/lib/library/format";
import { markedPieces } from "@/lib/search/marks";
import { pageSlots } from "@/lib/search/pages";
import { useSearchOverlay } from "@/lib/search/overlay-store";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/watch/lines";
import { STATUS_LABELS } from "@/lib/watch/words";

export const SEARCH_DEBOUNCE_MS = 250;

const SECTIONS: Record<SearchMatch, string> = {
  word: "In your videos",
  phrase: "Exact phrase",
  words: "All the words",
  translation: "In your translation",
};

const STATUS_DOT = {
  unknown: "bg-unknown",
  learning: "bg-learning",
  known: "bg-known",
  ignored: "bg-ignored",
} as const;

const KBD = "rounded-xs border border-border px-1 py-0.5 font-mono text-[11px] text-text-3";

function useDebounced(value: string, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

function Marked({ text, marks, lang }: { text: string; marks: SearchClip["marks"]; lang?: string }) {
  return (
    <span lang={lang}>
      {markedPieces(text, marks).map((piece, k) =>
        piece.marked ? (
          <mark key={k} className="rounded-xs bg-[var(--a35)] px-0.5 text-foreground">
            {piece.text}
          </mark>
        ) : (
          <Fragment key={k}>{piece.text}</Fragment>
        ),
      )}
    </span>
  );
}

function WordRow({ word, first, onOpen }: { word: SearchWord; first: SearchClip | undefined; onOpen(): void }) {
  return (
    <section aria-label="Word" className="flex flex-col gap-1 px-4 pt-1.5 pb-2.5">
      <h3 className="pt-1.5 text-[11px] font-semibold tracking-wide text-text-3">WORD</h3>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="min-w-0 flex-1">
          <b lang="de" className="text-lg">
            {word.lemma}
          </b>
          {[word.pos, word.gloss].filter(Boolean).map((part) => (
            <span key={part} className="text-text-3">
              {" · "}
              {part}
            </span>
          ))}
        </p>
        <span className="flex items-center gap-1.5 text-xs text-text-2">
          <span aria-hidden="true" className={cn("size-2 rounded-full", STATUS_DOT[word.status])} />
          {STATUS_LABELS[word.status]}
        </span>
        {first && (
          <Button asChild size="sm" variant="secondary">
            <Link href={`/watch/${first.video_id}?t=${first.start_ms}&word=${encodeURIComponent(word.lemma)}`} onClick={onOpen}>
              Details
            </Link>
          </Button>
        )}
      </div>
      {word.forms.length > 0 && (
        <p className="text-[13px] text-text-2">
          Found as{" "}
          {word.forms.map((form, k) => (
            <Fragment key={form}>
              {k > 0 && " · "}
              <span lang="de" className="font-semibold text-accent-text">
                {form}
              </span>
            </Fragment>
          ))}
        </p>
      )}
    </section>
  );
}

function ClipRow({
  clip,
  id,
  selected,
  previewing,
  picking,
  saving,
  failed,
  onHover,
  onOpen,
  onPreview,
  onMakeCard,
  onSave,
}: {
  clip: SearchClip;
  id: string;
  selected: boolean;
  previewing: boolean;
  picking: boolean;
  saving: number | null;
  failed: boolean;
  onHover(): void;
  onOpen(): void;
  onPreview(): void;
  onMakeCard(): void;
  onSave(i: number): void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const translationMatch = clip.match === "translation";
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      onPointerMove={onHover}
      className={cn("grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5", selected && "bg-[var(--a10)]")}
    >
      <button
        type="button"
        aria-label={`Play this clip, ${formatTime(clip.start_ms)}`}
        onClick={onPreview}
        style={{ "--tint": coverTint(clip.video_id) } as React.CSSProperties}
        className="relative flex aspect-video items-center justify-center overflow-hidden rounded-md bg-linear-135 from-[color-mix(in_srgb,var(--tint)_22%,var(--raised-2))] to-inset focus-visible:outline-2 focus-visible:outline-ring"
      >
        {!thumbFailed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbnailUrl(clip.youtube_video_id)}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setThumbFailed(true)}
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <Play aria-hidden="true" className="relative size-4 fill-white text-white drop-shadow" />
        <span className="absolute right-1 bottom-1 rounded-xs bg-black/70 px-1 font-mono text-[10px]">
          {formatTime(clip.start_ms)}
        </span>
      </button>
      <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-[1.45]">
        <Marked text={clip.text} marks={translationMatch ? [] : clip.marks} lang="de" />
        {clip.translation && (
          <span className="text-[13px] text-text-2">
            <Marked text={clip.translation} marks={translationMatch ? clip.marks : []} />
          </span>
        )}
        <span className="truncate text-xs text-text-3">
          {clip.video_title} · <span className="font-mono">{formatTime(clip.start_ms)}</span>
        </span>
        {picking && (
          <div role="group" aria-label="Pick a word to save" className="mt-1.5 flex flex-wrap gap-1.5">
            {clip.words.map((w) => (
              <button
                key={w.i}
                type="button"
                lang="de"
                disabled={w.saved || saving !== null}
                aria-label={w.saved ? `${w.text}, saved` : `Save ${w.text}`}
                onClick={() => onSave(w.i)}
                className={cn(
                  "flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-[13px] transition-colors hover:bg-raised hover:text-foreground disabled:pointer-events-none",
                  w.matched ? "text-accent-text" : "text-text-2",
                  w.saved && "border-transparent bg-raised-2 text-text-3",
                )}
              >
                {w.saved && <Check aria-hidden="true" className="size-3" />}
                {saving === w.i ? "Saving…" : w.text}
              </button>
            ))}
            {clip.words.length === 0 && <span className="text-xs text-text-3">No words to save in this line.</span>}
            {failed && <span className="text-xs text-destructive">Couldn&apos;t save</span>}
          </div>
        )}
        {previewing && (
          <div className="mt-2 w-full max-w-[360px]">
            <ClipPlayer clip={clip} autoPlay />
          </div>
        )}
      </div>
      <span className="flex items-center gap-2">
        <Button size="sm" variant="secondary" onClick={onOpen} tabIndex={selected ? 0 : -1} className={cn(!selected && "invisible")}>
          Open
        </Button>
        <MakeCardButton clip={clip} picking={picking} saving={saving !== null} failed={failed} selected={selected} onClick={onMakeCard} />
      </span>
    </div>
  );
}

const savedWord = (clip: SearchClip) => clip.word_i !== null && clip.words.some((w) => w.i === clip.word_i && w.saved);

function MakeCardButton({
  clip,
  picking,
  saving,
  failed,
  selected,
  onClick,
}: {
  clip: SearchClip;
  picking: boolean;
  saving: boolean;
  failed: boolean;
  selected: boolean;
  onClick(): void;
}) {
  if (savedWord(clip))
    return (
      <span className="flex h-8 items-center gap-1 px-2 text-xs text-text-2">
        <Check aria-hidden="true" className="size-3.5" /> Saved
      </span>
    );
  const direct = clip.word_i !== null;
  return (
    <Button
      size="sm"
      onClick={onClick}
      disabled={direct && saving}
      aria-expanded={direct ? undefined : picking}
      tabIndex={selected ? 0 : -1}
      className={cn(!selected && !saving && "invisible")}
    >
      {direct && saving ? "Saving…" : direct && failed ? "Couldn't save" : "Make card"}
    </Button>
  );
}

const PAGE_BUTTON =
  "flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 font-mono text-xs tabular-nums text-text-2 transition-colors hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40";

function Pager({ page, count, onChange }: { page: number; count: number; onChange(page: number): void }) {
  if (count <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center gap-0.5">
      <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)} className={PAGE_BUTTON}>
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      {pageSlots(page, count).map((slot, k) =>
        slot === "gap" ? (
          <span key={`gap-${k}`} aria-hidden="true" className="w-6 text-center">
            …
          </span>
        ) : (
          <button
            key={slot}
            type="button"
            aria-label={`Page ${slot + 1}`}
            aria-current={slot === page ? "page" : undefined}
            onClick={() => onChange(slot)}
            className={cn(PAGE_BUTTON, slot === page && "bg-tab-on font-semibold text-accent-text hover:bg-tab-on hover:text-accent-text")}
          >
            {slot + 1}
          </button>
        ),
      )}
      <button type="button" aria-label="Next page" disabled={page === count - 1} onClick={() => onChange(page + 1)} className={PAGE_BUTTON}>
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}

function Results({ query, exact, onClose }: { query: string; exact: boolean; onClose(): void }) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const search = useLibrarySearch(query, page, exact);
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const save = useSaveClipWord();
  const listRef = useRef<HTMLDivElement>(null);
  const clips = search.data?.items ?? [];
  const word = search.data?.word ?? null;
  const total = search.data?.total ?? 0;
  const pageSize = search.data?.page_size ?? 20;
  const pageCount = Math.ceil(total / pageSize);
  const key = (clip: SearchClip) => `${clip.video_id}-${clip.line_index}`;

  const open = (clip: SearchClip | undefined) => {
    if (!clip) return;
    onClose();
    router.push(`/watch/${clip.video_id}?t=${clip.start_ms}`);
  };

  const makeCard = (clip: SearchClip | undefined) => {
    if (!clip) return;
    if (clip.word_i === null) setPicking(picking === key(clip) ? null : key(clip));
    else if (!savedWord(clip) && !save.isPending) save.mutate({ clip, i: clip.word_i });
  };

  const savingOn = (clip: SearchClip) =>
    save.isPending && save.variables && key(save.variables.clip) === key(clip) ? save.variables.i : null;
  const failedOn = (clip: SearchClip) => save.isError && !!save.variables && key(save.variables.clip) === key(clip);

  const goTo = (next: number) => {
    setPage(next);
    setSelected(0);
    setPreview(null);
    setPicking(null);
    if (listRef.current) listRef.current.scrollTop = 0;
  };

  useEffect(() => {
    const input = document.getElementById("library-search-input");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setSelected((index) => Math.max(0, Math.min(clips.length - 1, index + (event.key === "ArrowDown" ? 1 : -1))));
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (event.metaKey || event.ctrlKey) makeCard(clips[selected]);
        else open(clips[selected]);
      }
    };
    input?.addEventListener("keydown", onKeyDown);
    return () => input?.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    document.getElementById(`search-clip-${selected}`)?.scrollIntoView({ block: "nearest" });
    document.getElementById("library-search-input")?.setAttribute("aria-activedescendant", clips.length ? `search-clip-${selected}` : "");
  }, [selected, clips.length]);

  if (search.isPending)
    return (
      <div aria-hidden="true" className="flex flex-col gap-2 p-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  if (search.isError)
    return (
      <div role="alert" className="flex flex-col items-center gap-3 px-4 py-8 text-center text-sm text-text-2">
        Search didn&apos;t work.
        <Button size="sm" variant="secondary" onClick={() => void search.refetch()}>
          Try again
        </Button>
      </div>
    );
  if (clips.length === 0)
    return (
      <p role="status" className="px-4 py-8 text-center text-sm text-text-2">
        No clips with “{query}” in your videos.
      </p>
    );

  const from = page * pageSize + 1;
  return (
    <>
      <div
        ref={listRef}
        aria-busy={search.isPlaceholderData}
        className={cn(
          "max-h-[min(560px,calc(100dvh-14rem))] overflow-y-auto overscroll-contain transition-opacity",
          search.isPlaceholderData && "opacity-60",
        )}
      >
        {word && page === 0 && <WordRow word={word} first={clips[0]?.match === "word" ? clips[0] : undefined} onOpen={onClose} />}
        <div role="listbox" id="library-search-results" aria-label="Clips">
          {clips.map((clip, index) => (
            <Fragment key={key(clip)}>
              {clip.match !== clips[index - 1]?.match && (
                <h3 role="presentation" className="px-4 pt-3 pb-1.5 text-[11px] font-semibold tracking-wide text-text-3">
                  {SECTIONS[clip.match].toUpperCase()}
                </h3>
              )}
              <ClipRow
                clip={clip}
                id={`search-clip-${index}`}
                selected={index === selected}
                previewing={preview === key(clip)}
                picking={picking === key(clip)}
                saving={savingOn(clip)}
                failed={failedOn(clip)}
                onHover={() => setSelected(index)}
                onOpen={() => open(clip)}
                onPreview={() => setPreview(preview === key(clip) ? null : key(clip))}
                onMakeCard={() => makeCard(clip)}
                onSave={(i) => save.mutate({ clip, i })}
              />
            </Fragment>
          ))}
        </div>
      </div>
      <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-4 py-2 text-xs text-text-3">
        <span>
          <kbd className={KBD}>↑↓</kbd> move
        </span>
        <span>
          <kbd className={KBD}>↵</kbd> open
        </span>
        <span>
          <kbd className={KBD}>⌘↵</kbd> make card
        </span>
        <span className="ml-auto font-mono tabular-nums">
          {pageCount > 1 ? `${from}–${from + clips.length - 1} of ${total}` : `${total} ${total === 1 ? "clip" : "clips"}`}
        </span>
        <Pager page={page} count={pageCount} onChange={goTo} />
      </footer>
    </>
  );
}

export default function SearchOverlay() {
  const { open, setOpen, toggle, query, setQuery, exact, toggleExact } = useSearchOverlay();
  const debounced = useDebounced(query.trim(), SEARCH_DEBOUNCE_MS);
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    setQuery("");
  }

  useShortcuts([{ code: "KeyK", mod: true, run: toggle }]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="top-[72px] flex w-[min(720px,calc(100%-2rem))] max-w-none translate-y-0 flex-col gap-0 overflow-hidden rounded-[20px] border-white/10 bg-popup p-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">Search your videos</DialogTitle>
        <DialogDescription className="sr-only">Find a word or phrase in your videos and open it at that line.</DialogDescription>
        <label className="flex items-center gap-2.5 border-b border-border px-4 py-4">
          <Search aria-hidden="true" className="size-5 text-text-3" />
          <input
            id="library-search-input"
            type="search"
            role="combobox"
            aria-expanded={debounced.length > 0}
            aria-controls="library-search-results"
            aria-label="Search your videos"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.altKey && event.code === "KeyE") {
                event.preventDefault();
                toggleExact();
              }
            }}
            placeholder="Search a word or phrase in your videos"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-text-3 [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            aria-pressed={exact}
            title="Match the words exactly as typed (Alt+E)"
            onClick={toggleExact}
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
              exact ? "border-transparent bg-tab-on text-accent-text" : "border-border text-text-3 hover:text-text-2",
            )}
          >
            Exact
          </button>
          <kbd className={KBD}>Esc</kbd>
        </label>
        {debounced ? (
          <Results key={`${debounced}|${exact}`} query={debounced} exact={exact} onClose={() => setOpen(false)} />
        ) : (
          <p className="px-4 py-6 text-sm text-text-3">
            Type a word or phrase. One word finds all its forms; a phrase finds it as written, then with the words apart.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
