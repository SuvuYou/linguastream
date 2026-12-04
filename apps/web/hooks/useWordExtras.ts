"use client";

import { getWordEtymologyRoute, getWordRelationsRoute } from "@linguastream/contracts";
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
