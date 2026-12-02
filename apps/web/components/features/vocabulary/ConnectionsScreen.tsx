"use client";

import type { WordConnection, WordConnectionVideo, WordConnections } from "@linguastream/contracts";
import { ArrowLeft, Ellipsis, Play, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import ClipPlayer from "@/components/features/review/ClipPlayer";
import Pager from "@/components/features/search/Pager";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useVocabularyWord } from "@/hooks/useVocabulary";
import { useDeleteConnection, useWordConnections } from "@/hooks/useWordConnections";
import { ApiRequestError } from "@/lib/api/client";
import { coverTint, thumbnailUrl } from "@/lib/library/format";
import { markedPieces } from "@/lib/search/marks";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/watch/lines";
import { STATUS_LABELS } from "@/lib/watch/words";

interface Selected {
  video: WordConnectionVideo;
  place: WordConnection;
}

const placeKey = (video: WordConnectionVideo, place: WordConnection) =>
  `${video.video_id ?? "removed"}|${place.id}`;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function meaningCounts(places: readonly WordConnection[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const place of places) {
    const gloss = place.meaning?.gloss;
    if (gloss) counts.set(gloss, (counts.get(gloss) ?? 0) + 1);
  }
  return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
}

function Sentence({ place, hidden = false, lang }: { place: WordConnection; hidden?: boolean; lang: string }) {
  return (
    <span lang={lang}>
      {markedPieces(place.sentence, place.marks).map((piece, k) =>
        !piece.marked ? (
          <Fragment key={k}>{piece.text}</Fragment>
        ) : hidden ? (
          <mark key={k} aria-label="hidden word" className="rounded-xs bg-raised-2 px-1 text-transparent select-none">
            {piece.text.replace(/./g, "•")}
          </mark>
        ) : (
          <b key={k} className="font-bold text-accent-text">
            {piece.text}
          </b>
        ),
      )}
    </span>
  );
}

function PlaceRow({
  video,
  place,
  language,
  selected,
  onPlay,
  onDelete,
}: {
  video: WordConnectionVideo;
  place: WordConnection;
  language: string;
  selected: boolean;
  onPlay(): void;
  onDelete(): void;
}) {
  return (
    <li
      className={cn(
        "grid grid-cols-[32px_minmax(0,1fr)_auto] items-start gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-border",
        selected && "outline-2 -outline-offset-2 outline-ring/60",
      )}
    >
      <button
        type="button"
        aria-label={`Play ${formatTime(place.start_ms)}`}
        disabled={video.removed}
        onClick={onPlay}
        className={cn(
          "flex size-8 items-center justify-center rounded-[9px] bg-play text-play-ink transition-colors hover:bg-play/90 focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:bg-raised-2 disabled:text-foreground disabled:opacity-40",
        )}
      >
        <Play aria-hidden="true" className="size-3 fill-current" />
      </button>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-sm leading-normal">
          <Sentence place={place} lang={language} />
        </span>
        {place.translation && <span className="text-[13px] text-text-2">{place.translation}</span>}
        <span className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-text-3">
          <span className="font-mono">{formatTime(place.start_ms)}</span>
          {place.meaning?.gloss && (
            <span className="rounded-sm bg-white/8 px-1.5 py-0.5 text-[11px] text-text-2">meaning: {place.meaning.gloss}</span>
          )}
        </span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`More actions: ${formatTime(place.start_ms)}`}
          className="flex size-8 items-center justify-center rounded-md text-text-3 transition-colors hover:bg-raised-2 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-raised-2"
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2 className="size-4" />
            Delete connection
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function VideoGroup({
  video,
  language,
  selected,
  onPlay,
  onDelete,
}: {
  video: WordConnectionVideo;
  language: string;
  selected: string | null;
  onPlay(place: WordConnection): void;
  onDelete(place: WordConnection): void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  return (
    <section aria-label={video.title} className="overflow-hidden rounded-2xl bg-panel">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span
          style={{ "--tint": coverTint(video.video_id ?? video.title) } as React.CSSProperties}
          className="relative h-10 w-[72px] flex-none overflow-hidden rounded-lg bg-linear-135 from-[color-mix(in_srgb,var(--tint)_22%,var(--raised-2))] to-inset"
        >
          {video.youtube_video_id && !thumbFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailUrl(video.youtube_video_id)}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setThumbFailed(true)}
              className="absolute inset-0 size-full object-cover"
            />
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <h2 className="truncate text-sm font-semibold">{video.title}</h2>
          <span className="text-[13px] text-text-3">
            {[video.removed ? "Can't be played" : video.channel_name, plural(video.connections.length, "connection")]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </header>
      <ul>
        {video.connections.map((place) => (
          <PlaceRow
            key={placeKey(video, place)}
            video={video}
            place={place}
            language={language}
            selected={selected === placeKey(video, place)}
            onPlay={() => onPlay(place)}
            onDelete={() => onDelete(place)}
          />
        ))}
      </ul>
    </section>
  );
}

function Practice({ places, language, onDone }: { places: Selected[]; language: string; onDone(): void }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const current = places[index]!;
  const last = index === places.length - 1;
  return (
    <section aria-label="Practice" className="flex flex-col gap-3">
      <span className="text-[13px] text-text-3">
        {index + 1} of {places.length} · {current.video.title}
      </span>
      {current.video.youtube_video_id && !current.video.removed ? (
        <ClipPlayer
          key={placeKey(current.video, current.place)}
          clip={{ youtube_video_id: current.video.youtube_video_id, start_ms: current.place.start_ms, end_ms: current.place.end_ms }}
          autoPlay
        />
      ) : (
        <p className="rounded-xl bg-inset p-4 text-sm text-text-3">This clip&apos;s video was removed.</p>
      )}
      <p className="text-base leading-[1.45] font-semibold">
        <Sentence place={current.place} hidden={!shown} lang={language} />
      </p>
      {shown ? (
        <>
          {current.place.translation && <span className="text-sm text-text-2">{current.place.translation}</span>}
          {current.place.meaning?.gloss && <span className="text-sm">Meaning: {current.place.meaning.gloss}</span>}
          <Button
            onClick={() => {
              if (last) onDone();
              else {
                setIndex(index + 1);
                setShown(false);
              }
            }}
          >
            {last ? "Done" : "Next"}
          </Button>
        </>
      ) : (
        <Button onClick={() => setShown(true)}>Show</Button>
      )}
      <Button variant="ghost" size="sm" onClick={onDone}>
        Stop practising
      </Button>
    </section>
  );
}

function Preview({
  selected,
  autoPlay,
  meanings,
  practiseCount,
  language,
  onPractise,
}: {
  selected: Selected | null;
  autoPlay: boolean;
  meanings: [string, number][];
  practiseCount: number;
  language: string;
  onPractise(): void;
}) {
  return (
    <>
      {selected && (
        <>
          <span className="text-[13px] text-text-3">
            {selected.video.title} · {formatTime(selected.place.start_ms)}–{formatTime(selected.place.end_ms)}
          </span>
          {selected.video.youtube_video_id && !selected.video.removed ? (
            <ClipPlayer
              key={placeKey(selected.video, selected.place)}
              clip={{ youtube_video_id: selected.video.youtube_video_id, start_ms: selected.place.start_ms, end_ms: selected.place.end_ms }}
              autoPlay={autoPlay}
            />
          ) : (
            <p className="rounded-xl bg-inset p-4 text-sm text-text-3">This clip&apos;s video was removed.</p>
          )}
          <p className="text-base leading-[1.45] font-semibold">
            <Sentence place={selected.place} lang={language} />
          </p>
          {selected.place.translation && <span className="text-sm text-text-2">{selected.place.translation}</span>}
        </>
      )}
      {meanings.length > 0 && (
        <div className="flex flex-col gap-1 rounded-xl bg-raised px-3 py-2.5">
          <b className="text-[13px]">Meanings across your clips</b>
          <span className="text-[13px] text-text-2">{meanings.map(([gloss, n]) => `${gloss} ×${n}`).join(" · ")}</span>
        </div>
      )}
      <Button disabled={practiseCount === 0} onClick={onPractise}>
        {practiseCount === 1 ? "Practise this connection" : `Practise these ${practiseCount} connections`}
      </Button>
    </>
  );
}

function Totals({ data }: { data: WordConnections }) {
  return <b className="text-foreground">{plural(data.total, "connection")}</b>;
}

export default function ConnectionsScreen({ wordId }: { wordId: string }) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [practising, setPractising] = useState(false);
  const word = useVocabularyWord(wordId);
  const places = useWordConnections(wordId, page);
  const remove = useDeleteConnection(wordId);

  const missing = (error: unknown) => error instanceof ApiRequestError && (error.status === 404 || error.status === 400);
  const notFound = missing(word.error) || missing(places.error);
  const data = places.data;
  const all: Selected[] = (data?.videos ?? []).flatMap((video) => video.connections.map((place) => ({ video, place })));
  const selected = all.find((s) => placeKey(s.video, s.place) === selectedKey) ?? all[0] ?? null;
  const meanings = meaningCounts(all.map((s) => s.place));
  const language = word.data?.language ?? "de";
  const lemma = word.data?.lemma ?? data?.lemma;
  const pos = all.find((s) => s.place.meaning)?.place.meaning?.entry_pos;
  const gloss = word.data?.own_translation ?? meanings[0]?.[0];

  const goTo = (next: number) => {
    setPage(next);
    setSelectedKey(null);
    setAutoPlay(false);
    setPractising(false);
  };

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 p-6 max-[560px]:p-4">
      <Button variant="ghost" size="sm" className="self-start" onClick={() => router.back()}>
        <ArrowLeft aria-hidden="true" className="size-4" /> Back
      </Button>
      {notFound ? (
        <p role="status" className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-text-2">
          This word isn&apos;t in your vocabulary.
        </p>
      ) : (
        <>
          <header className="flex flex-wrap items-end gap-4">
            <div className="mr-auto flex flex-col gap-1.5">
              <span className="flex flex-wrap items-baseline gap-2.5">
                {lemma ? (
                  <h1 lang={language} className="text-[26px] font-bold tracking-[-0.01em]">
                    {lemma}
                  </h1>
                ) : (
                  <Skeleton className="h-8 w-40" />
                )}
                {pos && <span className="rounded-sm bg-white/8 px-1.5 py-0.5 text-[11px] text-text-2">{pos}</span>}
                {word.data && <span className="text-xs text-text-2">{STATUS_LABELS[word.data.status]}</span>}
              </span>
              <span className="text-sm text-text-3">
                {gloss}
                {gloss && data ? " · " : ""}
                {data && <Totals data={data} />}
              </span>
            </div>
          </header>
          {places.isPending ? (
            <div aria-hidden="true" className="flex flex-col gap-4">
              <Skeleton className="h-40 w-full rounded-2xl" />
              <Skeleton className="h-28 w-full rounded-2xl" />
            </div>
          ) : places.isError ? (
            <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-panel px-6 py-10 text-center text-sm text-text-2">
              Couldn&apos;t load the connections.
              <Button size="sm" variant="secondary" onClick={() => void places.refetch()}>
                Try again
              </Button>
            </div>
          ) : all.length === 0 ? (
            <p role="status" className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-text-2">
              No connections yet. Save this word from a video or from search to add one.
            </p>
          ) : (
            <div className="flex flex-wrap items-start gap-5">
              <div
                aria-busy={places.isPlaceholderData}
                className={cn("flex min-w-0 flex-[999_1_520px] flex-col gap-4", places.isPlaceholderData && "opacity-60")}
              >
                {data!.videos.map((video) => (
                  <VideoGroup
                    key={video.video_id ?? "removed"}
                    video={video}
                    language={language}
                    selected={selected && placeKey(selected.video, selected.place)}
                    onPlay={(place) => {
                      setSelectedKey(placeKey(video, place));
                      setAutoPlay(true);
                      setPractising(false);
                    }}
                    onDelete={(place) => remove.mutate({ videoId: video.video_id, connection: place })}
                  />
                ))}
                <Pager page={page} count={Math.ceil(data!.video_total / data!.page_size)} onChange={goTo} />
              </div>
              <aside className="sticky top-3 flex max-w-[400px] flex-[1_1_320px] flex-col gap-3 rounded-[18px] bg-panel p-4">
                {practising ? (
                  <Practice places={all} language={language} onDone={() => setPractising(false)} />
                ) : (
                  <Preview
                    selected={selected}
                    autoPlay={autoPlay}
                    meanings={meanings}
                    practiseCount={all.length}
                    language={language}
                    onPractise={() => setPractising(true)}
                  />
                )}
              </aside>
            </div>
          )}
        </>
      )}
    </section>
  );
}
