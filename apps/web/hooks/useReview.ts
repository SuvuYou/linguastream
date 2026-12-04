"use client";

import {
  getReviewQueueRoute,
  getReviewUpcomingRoute,
  gradeReviewRoute,
  setWordStatusRoute,
  snoozeKnownHintRoute,
  undoReviewRoute,
  type ReviewRating,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";
import { endOfTomorrow } from "@/lib/review/summary";

export const reviewQueueKey = ["review-queue"];

export function useReviewQueue(listId?: string) {
  return useQuery({
    queryKey: [...reviewQueueKey, listId ?? null],
    queryFn: () => apiRequest(getReviewQueueRoute, { query: { limit: 20, list: listId } }),
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
}

export function useDueTomorrow(listId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["review-upcoming", listId ?? null],
    queryFn: () =>
      apiRequest(getReviewUpcomingRoute, { query: { until: endOfTomorrow(new Date()).toISOString(), list: listId } }),
    enabled,
  });
}

export function useGradeCard() {
  return useMutation({
    mutationFn: ({ cardId, rating, durationMs }: { cardId: string; rating: ReviewRating; durationMs: number }) =>
      apiRequest(gradeReviewRoute, {
        params: { cardId },
        body: { rating, duration_ms: durationMs },
      }),
    onError: () => toast.error("Couldn't save that answer. It will come back next session."),
  });
}

export function useUndoGrade() {
  return useMutation({
    mutationFn: (cardId: string) => apiRequest(undoReviewRoute, { params: { cardId } }),
    onError: () => toast.error("Couldn't undo the last answer"),
  });
}

/** Status only (D-041): the card keeps its schedule, and the session keeps its queue. */
export function useMarkKnown() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ language, lemma }: { language: string; lemma: string }) =>
      apiRequest(setWordStatusRoute, { body: { language, lemma, status: "known" } }),
    onSuccess: () => {
      for (const key of ["notebook", "vocabulary-word", "word-pack", "word-lookup"])
        void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useSnoozeKnownHint() {
  return useMutation({
    mutationFn: (cardId: string) => apiRequest(snoozeKnownHintRoute, { params: { cardId } }),
  });
}
