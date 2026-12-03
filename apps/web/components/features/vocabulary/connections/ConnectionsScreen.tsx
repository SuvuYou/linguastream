"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Pager from "@/components/features/search/Pager";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useVocabularyWord } from "@/hooks/useVocabulary";
import { useDeleteConnection, useWordConnections } from "@/hooks/useWordConnections";
import { ApiRequestError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { meaningCounts, placeKey, type Selected } from "./places";
import Practice from "./Practice";
import Preview from "./Preview";
import VideoGroup from "./VideoGroup";
import WordHeader from "./WordHeader";

export { meaningCounts };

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
          <WordHeader lemma={lemma} language={language} pos={pos} gloss={gloss} word={word.data} data={data} />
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
