"use client";

import { getWordEtymologyRoute, getWordRelationsRoute, getWordUsageRoute, type SenseRef } from "@linguastream/contracts";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useWordRelations(language: string, lemma: string, enabled: boolean) {
  return useQuery({
    queryKey: ["word-relations", language, lemma],
    queryFn: () => apiRequest(getWordRelationsRoute, { params: { language, lemma } }),
    enabled,
    staleTime: Infinity,
  });
}

export function useWordEtymology(language: string, lemma: string, enabled: boolean) {
  return useQuery({
    queryKey: ["word-etymology", language, lemma],
    queryFn: () => apiRequest(getWordEtymologyRoute, { params: { language, lemma } }),
    enabled,
    staleTime: Infinity,
  });
}

export function useWordUsage(language: string, ref: SenseRef, enabled: boolean) {
  return useQuery({
    queryKey: ["word-usage", language, ref.entry_word, ref.entry_pos, ref.sense_index],
    queryFn: () => apiRequest(getWordUsageRoute, { params: { language, lemma: ref.entry_word }, query: ref }),
    enabled,
    staleTime: Infinity,
  });
}
