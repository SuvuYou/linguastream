"use client";

import type { NotebookWord } from "@linguastream/contracts";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useNotebook } from "@/hooks/useNotebook";
import { cn } from "@/lib/utils";
import { readFilters, writeFilters, type NotebookFilters } from "@/lib/vocabulary/notebook";
import { useNotebookPrefs } from "@/lib/vocabulary/notebook-store";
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
              <ul aria-label="Words" aria-busy={notebook.isPlaceholderData} className={cn(notebook.isPlaceholderData && "opacity-60")}>
                {data.items.map((word) => (
                  <WordRow key={word.word_id} word={word} hideMeanings={hideMeanings} onEdit={() => setEditing(word)} />
                ))}
              </ul>
              <NotebookFooter data={data} onPage={(page) => navigate({ page })} />
            </>
          )
        )}
      </div>
      <EditDrawer word={editing} onClose={() => setEditing(null)} />
    </section>
  );
}
