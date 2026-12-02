"use client";

import { Play } from "lucide-react";
import MarkedSentence from "@/components/features/vocabulary/MarkedSentence";
import { Skeleton } from "@/components/ui/skeleton";
import { useWordUses } from "@/hooks/useWords";
import { formatTime } from "@/lib/watch/lines";

export default function UsesInVideo({
  videoId,
  lemma,
  language,
  onSeek,
}: {
  videoId: string;
  lemma: string;
  language: string;
  onSeek(ms: number): void;
}) {
  const uses = useWordUses(videoId, lemma);
  if (uses.isPending) return <Skeleton className="h-14 w-full rounded-lg" aria-hidden="true" />;
  const list = uses.data?.uses ?? [];
  if (list.length === 0) return null;
  return (
    <section aria-label="In this video" className="flex flex-col gap-2">
      <h3 className="flex items-baseline gap-2 px-1 pt-1 text-xs font-semibold tracking-wide text-text-3">
        In this video <span className="font-mono font-normal">{list.length}</span>
      </h3>
      <ul className="flex flex-col gap-1.5">
        {list.map((use) => (
          <li key={`${use.line_index}-${use.i}`}>
            <button
              type="button"
              onClick={() => onSeek(use.start_ms)}
              className="flex w-full items-start gap-2.5 rounded-lg bg-raised px-3 py-2.5 text-left transition-colors hover:bg-raised-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Play className="mt-1 size-3.5 shrink-0 text-text-3" aria-hidden="true" />
              <span lang={language} className="min-w-0 flex-1 text-sm leading-[1.45]">
                <MarkedSentence text={use.text} marks={use.marks} />
              </span>
              <span className="mt-0.5 font-mono text-xs text-text-3">{formatTime(use.start_ms)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
