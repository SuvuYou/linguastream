import type { VocabularyWordDetail, WordConnections } from "@linguastream/contracts";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABELS } from "@/lib/watch/words";
import { plural } from "./places";

export default function WordHeader({
  lemma,
  language,
  pos,
  gloss,
  word,
  data,
}: {
  lemma: string | undefined;
  language: string;
  pos: string | undefined;
  gloss: string | null | undefined;
  word: VocabularyWordDetail | undefined;
  data: WordConnections | undefined;
}) {
  return (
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
          {pos && <span className="rounded-sm bg-foreground/8 px-1.5 py-0.5 text-[11px] text-text-2">{pos}</span>}
          {word && <span className="text-xs text-text-2">{STATUS_LABELS[word.status]}</span>}
        </span>
        <span className="text-sm text-text-3">
          {gloss}
          {gloss && data ? " · " : ""}
          {data && <b className="text-foreground">{plural(data.total, "connection")}</b>}
        </span>
      </div>
    </header>
  );
}
