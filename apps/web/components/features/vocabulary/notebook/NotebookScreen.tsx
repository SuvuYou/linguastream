"use client";

import type { NotebookWord } from "@linguastream/contracts";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BULK_WORDS_MAX } from "@linguastream/contracts";
import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { useNotebook, useQuickStatus } from "@/hooks/useNotebook";
import { cn } from "@/lib/utils";
import { readFilters, writeFilters, type NotebookFilters } from "@/lib/vocabulary/notebook";
import { useNotebookPrefs } from "@/lib/vocabulary/notebook-store";
import BulkBar from "./BulkBar";
import EditDrawer from "./EditDrawer";
import FilterBar from "./FilterBar";
import ListsRail from "./ListsRail";
import NotebookFooter from "./NotebookFooter";
import { NotebookEmpty, NotebookError, NotebookLoading, NotebookNoMatch } from "./NotebookStates";
import SearchBox from "./SearchBox";
import SortSelect from "./SortSelect";
import StatusTabs from "./StatusTabs";
import WordRow from "./WordRow";

function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const filters = readFilters(useSearchParams());
  const replace = (query: string) => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  return {
    filters,
    navigate: (patch: Partial<NotebookFilters>) => replace(writeFilters({ ...filters, page: 0, ...patch })),
    clear: () => replace(""),
  };
}

export default function NotebookScreen() {
  const { filters, navigate, clear } = useUrlFilters();
  const notebook = useNotebook(filters);
  const hideMeanings = useNotebookPrefs((state) => state.hideMeanings);
  const [editing, setEditing] = useState<NotebookWord | null>(null);
  const data = notebook.data;
  const quickStatus = useQuickStatus();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const scopeKey = JSON.stringify({ ...filters, page: 0 });
  const [seenScope, setSeenScope] = useState(scopeKey);
  if (scopeKey !== seenScope) {
    setSeenScope(scopeKey);
    setSelected(new Set());
  }
  const clearSelection = () => setSelected(new Set());
  useEffect(() => {
    if (selected.size === 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setSelected(new Set());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected.size]);
  const full = selected.size >= BULK_WORDS_MAX;
  const toggle = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on && next.size < BULK_WORDS_MAX) next.add(id);
      else next.delete(id);
      return next;
    });
  const pageIds = data?.items.map((word) => word.word_id) ?? [];
  const pageChosen = pageIds.filter((id) => selected.has(id)).length;
  const togglePage = (on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      for (const id of pageIds) {
        if (!on) next.delete(id);
        else if (next.size < BULK_WORDS_MAX) next.add(id);
      }
      return next;
    });

  return (
    <section className="mx-auto flex w-full max-w-[1400px] gap-8 p-6 max-[900px]:flex-col max-[900px]:gap-4 max-[560px]:p-4">
      <ListsRail data={data} current={filters.list} onPick={(list) => navigate({ list })} />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-[26px] leading-tight font-bold">Vocabulary</h1>
          <SearchBox value={filters.q} onChange={(q) => q !== filters.q && navigate({ q })} />
          <SortSelect value={filters.sort} onChange={(sort) => navigate({ sort })} />
        </div>
        <StatusTabs value={filters.status} counts={data?.counts} onChange={(status) => navigate({ status })} />
        <FilterBar filters={filters} video={data?.video} onChange={navigate} />

        {notebook.isPending ? (
          <NotebookLoading />
        ) : notebook.isError && !data ? (
          <NotebookError onRetry={() => void notebook.refetch()} />
        ) : data && data.vocabulary_total === 0 ? (
          <NotebookEmpty />
        ) : data && data.items.length === 0 ? (
          <NotebookNoMatch onClear={clear} />
        ) : (
          data && (
            <>
              <div className="flex items-center gap-3 px-2 text-[13px] text-text-3">
                <Checkbox
                  aria-label="Select this page"
                  checked={pageChosen === 0 ? false : pageChosen === pageIds.length ? true : "indeterminate"}
                  onCheckedChange={(checked) => togglePage(checked === true)}
                />
                <span>
                  {selected.size > 0 ? `${selected.size} selected` : "Select words to change several at once"}
                  {full && ` · at most ${BULK_WORDS_MAX} at a time`}
                </span>
              </div>
              <ul id="notebook-words" aria-label="Words" aria-busy={notebook.isPlaceholderData} className={cn(notebook.isPlaceholderData && "opacity-60", selected.size > 0 && "pb-24")}>
                {data.items.map((word) => (
                  <WordRow
                    key={word.word_id}
                    word={word}
                    hideMeanings={hideMeanings}
                    onEdit={() => setEditing(word)}
                    selected={selected.has(word.word_id)}
                    selectDisabled={full}
                    onSelect={(on) => toggle(word.word_id, on)}
                    onStatus={(status) => quickStatus.mutate({ wordId: word.word_id, status })}
                  />
                ))}
              </ul>
              <NotebookFooter data={data} onPage={(page) => navigate({ page })} />
            </>
          )
        )}
      </div>
      <EditDrawer word={editing} onClose={() => setEditing(null)} />
      {selected.size > 0 && (
        <BulkBar
          ids={[...selected]}
          lists={data?.lists ?? []}
          current={data?.lists.find((list) => list.id === filters.list)}
          onDone={clearSelection}
          onClear={clearSelection}
        />
      )}
    </section>
  );
}
