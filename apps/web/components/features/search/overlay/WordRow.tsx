import type { SearchClip, SearchWord } from "@linguastream/contracts";
import Link from "next/link";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/watch/words";

const STATUS_DOT = {
  unknown: "bg-unknown",
  learning: "bg-learning",
  known: "bg-known",
  ignored: "bg-ignored",
} as const;

export default function WordRow({ word, first, onOpen }: { word: SearchWord; first: SearchClip | undefined; onOpen(): void }) {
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
