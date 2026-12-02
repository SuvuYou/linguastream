"use client";

import {
  getVocabularyWordRoute,
  updateVocabularyWordRoute,
  type UpdateVocabularyWord,
  type VocabularyWordDetail,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";

export const vocabularyWordKey = (wordId: string | null) => ["vocabulary-word", wordId];

export function useVocabularyWord(wordId: string | null) {
  return useQuery({
    queryKey: vocabularyWordKey(wordId),
    queryFn: () => apiRequest(getVocabularyWordRoute, { params: { wordId: wordId! } }),
    enabled: wordId !== null,
    staleTime: 60_000,
  });
}

export function useUpdateVocabularyWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ wordId, body }: { wordId: string; body: UpdateVocabularyWord }) =>
      apiRequest(updateVocabularyWordRoute, { params: { wordId }, body }),
    onSuccess: (detail: VocabularyWordDetail) => {
      queryClient.setQueryData(vocabularyWordKey(detail.word_id), detail);
      void queryClient.invalidateQueries({ queryKey: ["word-lookup"] });
      void queryClient.invalidateQueries({ queryKey: ["word-pack"] });
    },
    onError: () => toast.error("Couldn't save your changes"),
  });
}
