"use client";

import type { SearchClip, SearchMatch, SearchWord } from "@linguastream/contracts";
import { Play, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import ClipPlayer from "@/components/features/review/ClipPlayer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrarySearch } from "@/hooks/useLibrarySearch";
import { useShortcuts } from "@/hooks/useShortcuts";
import { coverTint, thumbnailUrl } from "@/lib/library/format";
import { markedPieces } from "@/lib/search/marks";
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
  onHover,
  onOpen,
  onPreview,
}: {
  clip: SearchClip;
  id: string;
  selected: boolean;
  previewing: boolean;
  onHover(): void;
  onOpen(): void;
  onPreview(): void;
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
        {previewing && (
          <div className="mt-2 w-full max-w-[360px]">
            <ClipPlayer clip={clip} autoPlay />
          </div>
        )}
      </div>
      <Button size="sm" variant="secondary" onClick={onOpen} className={cn(!selected && "invisible")} tabIndex={selected ? 0 : -1}>
        Open
      </Button>
    </div>
  );
}

function Results({ query, onClose }: { query: string; onClose(): void }) {
  const router = useRouter();
  const search = useLibrarySearch(query);
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const clips = search.data?.pages.flatMap((page) => page.items) ?? [];
  const word = search.data?.pages[0]?.word ?? null;
  const total = search.data?.pages[0]?.total ?? 0;
  const key = (clip: SearchClip) => `${clip.video_id}-${clip.line_index}`;

  const open = (clip: SearchClip | undefined) => {
    if (!clip) return;
    onClose();
    router.push(`/watch/${clip.video_id}?t=${clip.start_ms}`);
  };

  useEffect(() => {
    const input = document.getElementById("library-search-input");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setSelected((index) => Math.max(0, Math.min(clips.length - 1, index + (event.key === "ArrowDown" ? 1 : -1))));
      } else if (event.key === "Enter") {
        event.preventDefault();
        open(clips[selected]);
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

  const onScroll = () => {
    const list = listRef.current;
    if (!list || !search.hasNextPage || search.isFetchingNextPage) return;
    if (list.scrollTop + list.clientHeight >= list.scrollHeight - 80) void search.fetchNextPage();
  };

  return (
    <>
      <div ref={listRef} onScroll={onScroll} className="max-h-[min(560px,calc(100dvh-14rem))] overflow-y-auto overscroll-contain">
        {word && <WordRow word={word} first={clips[0]?.match === "word" ? clips[0] : undefined} onOpen={onClose} />}
        <div role="listbox" id="library-search-results" aria-label="Clips">
          {clips.map((clip, index) => (
            <Fragment key={key(clip)}>
              {clip.match !== clips[index - 1]?.match && (
                <h3 role="presentation" className="px-4 pt-3 pb-1.5 text-[11px] font-semibold tracking-wide text-text-3">
                  {SECTIONS[clip.match].toUpperCase()} · {clips.filter((c) => c.match === clip.match).length}
                </h3>
              )}
              <ClipRow
                clip={clip}
                id={`search-clip-${index}`}
                selected={index === selected}
                previewing={preview === key(clip)}
                onHover={() => setSelected(index)}
                onOpen={() => open(clip)}
                onPreview={() => setPreview(preview === key(clip) ? null : key(clip))}
              />
            </Fragment>
          ))}
          {search.isFetchingNextPage && <Skeleton aria-hidden="true" className="mx-4 my-2 h-14" />}
        </div>
      </div>
      <footer className="flex flex-wrap items-center gap-4 border-t border-border px-4 py-2.5 text-xs text-text-3">
        <span>
          <kbd className={KBD}>↑↓</kbd> move
        </span>
        <span>
          <kbd className={KBD}>↵</kbd> open
        </span>
        <span className="ml-auto font-mono">
          {total} {total === 1 ? "clip" : "clips"}
        </span>
      </footer>
    </>
  );
}

export default function SearchOverlay() {
  const { open, setOpen, toggle, query, setQuery } = useSearchOverlay();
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
            placeholder="Search a word or phrase in your videos"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-text-3 [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className={KBD}>Esc</kbd>
        </label>
        {debounced ? (
          <Results key={debounced} query={debounced} onClose={() => setOpen(false)} />
        ) : (
          <p className="px-4 py-6 text-sm text-text-3">
            Type a word or phrase. One word finds all its forms; a phrase finds it as written, then with the words apart.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
