"use client";

import {
  deleteVocabularyWordRoute,
  listVideosRoute,
  listVocabularyRoute,
  setWordStatusRoute,
  type SetWordStatus,
} from "@linguastream/contracts";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";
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
    for (const key of [[NOTEBOOK_KEY], ["vocabulary-word"], ["word-pack"], ["word-lookup"], ["word-connections"], ["library-search"], reviewQueueKey])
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
