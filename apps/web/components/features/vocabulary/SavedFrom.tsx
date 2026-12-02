"use client";

import type { ReviewConnection } from "@linguastream/contracts";
import { Play } from "lucide-react";
import Link from "next/link";
import { Item } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { useVocabularyWord } from "@/hooks/useVocabulary";
import { formatTime } from "@/lib/watch/lines";
import MarkedSentence from "./MarkedSentence";

const ROW = "flex-nowrap items-start gap-2.5 text-left hover:bg-raised-2";

function Place({ place, language }: { place: ReviewConnection; language: string }) {
  return (
    <>
      <Play className="mt-1 size-3.5 shrink-0 text-text-3" aria-hidden="true" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span lang={language} className="text-sm leading-[1.45]">
          <MarkedSentence text={place.sentence} marks={place.highlight} />
        </span>
        <span className="truncate text-xs text-text-3">
          <span className="font-mono">{formatTime(place.start_ms)}</span> · {place.video_title}
        </span>
      </span>
    </>
  );
}

export default function SavedFrom({
  wordId,
  videoId,
  language,
  onSeek,
}: {
  wordId: string;
  videoId: string;
  language: string;
  onSeek(ms: number): void;
}) {
  const word = useVocabularyWord(wordId);
  if (word.isPending) return <Skeleton className="h-14 w-full rounded-lg" aria-hidden="true" />;
  const places = word.data?.places ?? [];
  if (places.length === 0) return null;
  const more = (word.data?.places_total ?? 0) - places.length;
  return (
    <section aria-label="Saved from" className="flex flex-col gap-2">
      <span className="flex items-center justify-between px-1 pt-1">
        <h3 className="text-xs font-semibold tracking-wide text-text-3">Saved from</h3>
        <Link href={`/dashboard/vocabulary/${wordId}/connections`} className="text-xs text-accent-text hover:underline">
          All places
        </Link>
      </span>
      <ul className="flex flex-col gap-1.5">
        {places.map((place) => (
          <li key={place.id}>
            {place.video_id === videoId ? (
              <Item asChild variant="muted" size="xs" className={ROW}>
                <button type="button" onClick={() => onSeek(place.start_ms)}>
                  <Place place={place} language={language} />
                </button>
              </Item>
            ) : place.video_id ? (
              <Item asChild variant="muted" size="xs" className={ROW}>
                <Link href={`/watch/${place.video_id}?t=${place.start_ms}`}>
                  <Place place={place} language={language} />
                </Link>
              </Item>
            ) : (
              <Item variant="muted" size="xs" className="flex-nowrap items-start gap-2.5">
                <Place place={place} language={language} />
              </Item>
            )}
          </li>
        ))}
      </ul>
      {more > 0 && <span className="px-1 text-xs text-text-3">and {more} more</span>}
    </section>
  );
}
