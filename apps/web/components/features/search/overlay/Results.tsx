import type { SearchClip, SearchScope } from "@linguastream/contracts";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLibrarySearch, useSaveClipWord } from "@/hooks/useLibrarySearch";
import { cn } from "@/lib/utils";
import ClipRow from "./ClipRow";
import { savedWord } from "./MakeCardButton";
import ResultsFooter from "./ResultsFooter";
import { SECTIONS, WHERE } from "./text";
import WordRow from "./WordRow";

export default function Results({
  query,
  exact,
  scope,
  onClose,
}: {
  query: string;
  exact: boolean;
  scope: SearchScope;
  onClose(): void;
}) {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const search = useLibrarySearch(query, page, exact, scope);
  const [selected, setSelected] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const save = useSaveClipWord();
  const listRef = useRef<HTMLDivElement>(null);
  const clips = search.data?.items ?? [];
  const word = search.data?.word ?? null;
  const total = search.data?.total ?? 0;
  const pageSize = search.data?.page_size ?? 20;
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
        No clips with “{query}” {WHERE[scope]}.
      </p>
    );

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
      <ResultsFooter page={page} pageSize={pageSize} total={total} shown={clips.length} onPage={goTo} />
    </>
  );
}
