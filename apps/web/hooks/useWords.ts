"use client";

import {
  getSavedWordsRoute,
  getWordPackRoute,
  getWordUsesRoute,
  lookupWordRoute,
  saveWordRoute,
  getWordSenseRoute,
  setWordSenseRoute,
  setWordStatusRoute,
  type SetWordSense,
  type WordSense,
  type SetWordStatus,
  type WordLookup,
  type WordPack,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";
import type { WordStatuses, WordTarget } from "@/lib/watch/words";

const packKey = (videoId: string) => ["word-pack", videoId];
const lookupKey = (videoId: string) => ["word-lookup", videoId];
const usesKey = (videoId: string, lemma: string | null) => ["word-uses", videoId, lemma];
export const savedWordsKey = (videoId: string) => ["saved-words", videoId];

export function useSavedWords(videoId: string, enabled: boolean) {
  return useQuery({
    queryKey: savedWordsKey(videoId),
    queryFn: () => apiRequest(getSavedWordsRoute, { params: { videoId } }),
    enabled,
  });
}

export function useWordPack(videoId: string, enabled: boolean) {
  return useQuery({
    queryKey: packKey(videoId),
    queryFn: () => apiRequest(getWordPackRoute, { params: { videoId } }),
    enabled,
    staleTime: 5 * 60_000,
  });
}

const usesQuery = (videoId: string, lemma: string) => ({
  queryKey: usesKey(videoId, lemma),
  queryFn: () => apiRequest(getWordUsesRoute, { params: { videoId, lemma } }),
  staleTime: 5 * 60_000,
});

export function useWordUses(videoId: string, lemma: string | null) {
  return useQuery({ ...usesQuery(videoId, lemma ?? ""), enabled: !!lemma });
}

export function useFetchWordUses(videoId: string) {
  const queryClient = useQueryClient();
  return useCallback((lemma: string) => queryClient.fetchQuery(usesQuery(videoId, lemma)), [queryClient, videoId]);
}

export function useWordStatuses(videoId: string, enabled: boolean): WordStatuses | undefined {
  const pack = useQuery({
    queryKey: packKey(videoId),
    queryFn: () => apiRequest(getWordPackRoute, { params: { videoId } }),
    enabled,
    staleTime: 5 * 60_000,
  });
  const words = pack.data?.words;
  return useMemo(
    () => (words ? new Map(words.map((word) => [word.lemma, word.status])) : undefined),
    [words],
  );
}

export function useWordTranslations(videoId: string, enabled: boolean): ReadonlyMap<string, string> | undefined {
  const pack = useQuery({
    queryKey: packKey(videoId),
    queryFn: () => apiRequest(getWordPackRoute, { params: { videoId } }),
    enabled,
    staleTime: 5 * 60_000,
  });
  const words = pack.data?.words;
  return useMemo(() => {
    if (!words) return undefined;
    const map = new Map<string, string>();
    for (const word of words) {
      const text = word.own_translation ?? word.gloss;
      if (text) map.set(word.lemma, text);
    }
    return map;
  }, [words]);
}

export function useWordLookup(videoId: string, target: WordTarget | null) {
  return useQuery({
    queryKey: [...lookupKey(videoId), target?.index, target?.i],
    queryFn: () =>
      apiRequest(lookupWordRoute, {
        params: { videoId, index: String(target!.index), i: String(target!.i) },
      }),
    enabled: target !== null,
    staleTime: 5 * 60_000,
  });
}

function writeStatus(queryClient: QueryClient, videoId: string, { lemma, status }: SetWordStatus) {
  queryClient.setQueryData<WordPack>(packKey(videoId), (pack) =>
    pack && {
      ...pack,
      words: pack.words.map((word) => (word.lemma === lemma ? { ...word, status } : word)),
    },
  );
  queryClient.setQueriesData<WordLookup>({ queryKey: lookupKey(videoId) }, (lookup) =>
    lookup && lookup.lemma === lemma ? { ...lookup, status } : lookup,
  );
}

export function useSetWordStatus(videoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (change: SetWordStatus) => apiRequest(setWordStatusRoute, { body: change }),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: packKey(videoId) });
      const pack = queryClient.getQueryData<WordPack>(packKey(videoId));
      const lookups = queryClient.getQueriesData<WordLookup>({ queryKey: lookupKey(videoId) });
      writeStatus(queryClient, videoId, change);
      return { pack, lookups };
    },
    onError: (_error, _change, context) => {
      queryClient.setQueryData(packKey(videoId), context?.pack);
      for (const [key, data] of context?.lookups ?? []) queryClient.setQueryData(key, data);
      toast.error("Couldn't save the word's status");
    },
  });
}

export function useSaveWord(videoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (target: WordTarget) =>
      apiRequest(saveWordRoute, {
        params: { videoId, index: String(target.index), i: String(target.i) },
      }),
    onSuccess: (saved, target) => {
      writeStatus(queryClient, videoId, saved);
      void queryClient.invalidateQueries({ queryKey: ["vocabulary-word"] });
      void queryClient.invalidateQueries({ queryKey: savedWordsKey(videoId) });
      queryClient.setQueriesData<WordLookup>({ queryKey: lookupKey(videoId) }, (lookup) =>
        lookup && lookup.lemma === saved.lemma
          ? {
              ...lookup,
              connections: saved.connections,
              saved_here: lookup.saved_here || lookup.line_index === target.index,
            }
          : lookup,
      );
      void queryClient.invalidateQueries({
        queryKey: lookupKey(videoId),
        predicate: (query) => (query.state.data as WordLookup | undefined)?.lemma === saved.lemma,
      });
      toast.success(
        saved.already_saved
          ? `"${saved.lemma}" is already saved from this line`
          : `Saved "${saved.lemma}"`,
      );
    },
    onError: () => toast.error("Couldn't save the word"),
  });
}

const senseKey = (videoId: string, target: WordTarget | null) => ["word-sense", videoId, target?.index, target?.i];

export function useWordSense(videoId: string, target: WordTarget | null, enabled: boolean) {
  return useQuery({
    queryKey: senseKey(videoId, target),
    queryFn: () =>
      apiRequest(getWordSenseRoute, {
        params: { videoId, index: String(target!.index), i: String(target!.i) },
      }),
    enabled: enabled && target !== null,
    staleTime: Infinity,
    retry: false,
  });
}

export function useSetWordSense(videoId: string, target: WordTarget | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (choice: SetWordSense) =>
      apiRequest(setWordSenseRoute, {
        params: { videoId, index: String(target!.index), i: String(target!.i) },
        body: choice,
      }),
    onSuccess: (sense) => queryClient.setQueryData<WordSense>(senseKey(videoId, target), sense),
    onError: () => toast.error("Couldn't save that meaning"),
  });
}

