"use client";

import { saveWordRoute, searchLibraryRoute, type SearchClip, type SearchPage, type SearchScope } from "@linguastream/contracts";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useLibrarySearch(query: string, page: number, exact = false, scope: SearchScope = "original") {
  return useQuery({
    queryKey: ["library-search", query, page, exact, scope],
    queryFn: () => apiRequest(searchLibraryRoute, { query: { q: query, page, exact: exact ? "1" : undefined, in: scope } }),
    placeholderData: keepPreviousData,
    enabled: query.length > 0,
    staleTime: 60_000,
  });
}

export interface ClipWordTarget {
  clip: SearchClip;
  i: number;
}

export function useSaveClipWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ clip, i }: ClipWordTarget) =>
      apiRequest(saveWordRoute, { params: { videoId: clip.video_id, index: String(clip.line_index), i: String(i) } }),
    onSuccess: (saved, { clip }) => {
      queryClient.setQueriesData<SearchPage>({ queryKey: ["library-search"] }, (page) =>
        page && {
          ...page,
          word: page.word?.lemma === saved.lemma ? { ...page.word, status: saved.status } : page.word,
          items: page.items.map((item) =>
            item.video_id === clip.video_id && item.line_index === clip.line_index
              ? { ...item, words: item.words.map((w) => (w.lemma === saved.lemma ? { ...w, saved: true } : w)) }
              : item,
          ),
        },
      );
      void queryClient.invalidateQueries({ queryKey: ["vocabulary-word"] });
      void queryClient.invalidateQueries({ queryKey: ["word-pack", clip.video_id] });
      void queryClient.invalidateQueries({ queryKey: ["word-lookup", clip.video_id] });
    },
  });
}
