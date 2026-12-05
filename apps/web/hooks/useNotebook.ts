"use client";

import {
  ANKI_EXPORT_FILENAME,
  bulkWordsRoute,
  exportWordsRoute,
  type BulkWordAction,
  type NotebookPage,
  type WordStatus,
  deleteVocabularyWordRoute,
  listVideosRoute,
  listVocabularyRoute,
  setWordStatusRoute,
  type SetWordStatus,
} from "@linguastream/contracts";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiDownload, apiRequest } from "@/lib/api/client";
import { saveFile } from "@/lib/vocabulary/download";
import type { NotebookFilters } from "@/lib/vocabulary/notebook";
import { reviewQueueKey } from "./useReview";

export const NOTEBOOK_KEY = "notebook";

export function useNotebook(filters: NotebookFilters) {
  return useQuery({
    queryKey: [NOTEBOOK_KEY, filters],
    queryFn: () =>
      apiRequest(listVocabularyRoute, {
        query: {
          status: filters.status ?? undefined,
          list: filters.list ?? undefined,
          video: filters.video ?? undefined,
          saved: filters.saved ?? undefined,
          q: filters.q || undefined,
          from: filters.from ?? undefined,
          to: filters.to ?? undefined,
          pos: filters.pos ?? undefined,
          gender: filters.gender ?? undefined,
          verb: filters.verb ?? undefined,
          sort: filters.sort,
          page: filters.page,
        },
      }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** The user's videos for the picker: asked for only while the picker is open, one library page at a time. */
export function useVideoSearch(search: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: ["video-picker", search],
    queryFn: ({ pageParam }) => apiRequest(listVideosRoute, { query: { page: pageParam, q: search || undefined } }),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.page_size < last.total ? last.page + 1 : undefined),
    enabled,
    staleTime: 60_000,
  });
}

function useRefreshWords() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of [[NOTEBOOK_KEY], ["vocabulary-word"], ["word-pack"], ["word-lookup"], ["word-connections"], ["library-search"], ["lists"], reviewQueueKey])
      void queryClient.invalidateQueries({ queryKey: key });
  };
}

export function useSetStatus() {
  const refresh = useRefreshWords();
  return useMutation({
    mutationFn: (change: SetWordStatus) => apiRequest(setWordStatusRoute, { body: change }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't save the word's status"),
  });
}

export function useDeleteWord() {
  const refresh = useRefreshWords();
  return useMutation({
    mutationFn: (wordId: string) => apiRequest(deleteVocabularyWordRoute, { params: { wordId } }),
    onSuccess: (word) => {
      refresh();
      toast.success(`Deleted "${word.lemma}" from your vocabulary`);
    },
    onError: () => toast.error("Couldn't delete the word"),
  });
}

const words = (n: number) => (n === 1 ? "1 word" : `${n} words`);

const DONE: Record<BulkWordAction["type"], (n: number) => string> = {
  set_status: (n) => `Changed the status of ${words(n)}`,
  add_to_list: (n) => `Added ${words(n)} to the list`,
  remove_from_list: (n) => `Removed ${words(n)} from the list`,
  delete: (n) => `Deleted ${words(n)} from your vocabulary`,
};

export function useBulkWords() {
  const refresh = useRefreshWords();
  return useMutation({
    mutationFn: ({ ids, action }: { ids: string[]; action: BulkWordAction }) =>
      apiRequest(bulkWordsRoute, { body: { word_ids: ids, action } }),
    onSuccess: (result) => {
      refresh();
      toast.success(DONE[result.action](result.affected));
    },
    onError: () => toast.error("Couldn't change the selected words"),
  });
}

export function useExportWords() {
  return useMutation({
    mutationFn: (ids: string[]) => apiDownload(exportWordsRoute, { body: { word_ids: ids } }),
    onSuccess: (file) => saveFile(file, ANKI_EXPORT_FILENAME),
    onError: () => toast.error("Couldn't export the words"),
  });
}

export function useQuickStatus() {
  const queryClient = useQueryClient();
  const refresh = useRefreshWords();
  return useMutation({
    mutationFn: ({ wordId, status }: { wordId: string; status: WordStatus }) =>
      apiRequest(bulkWordsRoute, { body: { word_ids: [wordId], action: { type: "set_status", status } } }),
    onMutate: async ({ wordId, status }) => {
      await queryClient.cancelQueries({ queryKey: [NOTEBOOK_KEY] });
      const before = queryClient.getQueriesData<NotebookPage>({ queryKey: [NOTEBOOK_KEY] });
      queryClient.setQueriesData<NotebookPage>({ queryKey: [NOTEBOOK_KEY] }, (page) =>
        page && { ...page, items: page.items.map((item) => (item.word_id === wordId ? { ...item, status } : item)) },
      );
      return { before };
    },
    onError: (_error, _change, context) => {
      for (const [key, data] of context?.before ?? []) queryClient.setQueryData(key, data);
      toast.error("Couldn't save the word's status");
    },
    onSettled: refresh,
  });
}
