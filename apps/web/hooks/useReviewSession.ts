"use client";

import type {
  ReviewCard,
  ReviewRating,
  VocabularyWordDetail,
} from "@linguastream/contracts";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLists } from "@/hooks/useLists";
import { usePreferences } from "@/hooks/usePreferences";
import {
  reviewQueueKey,
  useGradeCard,
  useReviewQueue,
  useUndoGrade,
} from "@/hooks/useReview";
import { ApiRequestError } from "@/lib/api/client";
import {
  readDirection,
  subscribeDirection,
  writeDirection,
  type Direction,
} from "@/lib/review/intervals";
import { withEdits } from "@/lib/review/edits";
import type { SessionAnswer } from "@/lib/review/summary";

export function useReviewSession(listId?: string) {
  const queryClient = useQueryClient();
  const queue = useReviewQueue(listId);
  const lists = useLists(Boolean(listId));
  const list = listId
    ? lists.data?.lists.find((l) => l.id === listId)
    : undefined;
  const preferences = usePreferences();
  const layout = list?.card_layout ?? preferences.card_layout;
  const listMissing =
    queue.error instanceof ApiRequestError && queue.error.status === 404;
  const grade = useGradeCard();
  const undo = useUndoGrade();
  const [cards, setCards] = useState<ReviewCard[]>([]);
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<SessionAnswer[]>([]);
  const [editing, setEditing] = useState(false);
  const [practice, setPractice] = useState<ReviewCard[] | null>(null);
  const direction = useSyncExternalStore<Direction>(
    subscribeDirection,
    readDirection,
    () => "word",
  );
  const [loadedAt, setLoadedAt] = useState<unknown>(null);
  const shownAt = useRef(0);

  if (queue.data && queue.data !== loadedAt) {
    setLoadedAt(queue.data);
    setCards((current) => [...current.slice(0, position), ...queue.data.cards]);
  }

  const card = cards[position];
  const remaining = queue.data
    ? Math.max(queue.data.due_count - answers.length, cards.length - position)
    : 0;

  useEffect(() => {
    shownAt.current = performance.now();
  }, [card?.card_id]);

  const answer = useCallback(
    (rating: ReviewRating) => {
      if (!card || !revealed) return;
      const next = position + 1;
      const durationMs = Math.round(performance.now() - shownAt.current);
      grade.mutate(
        { cardId: card.card_id, rating, durationMs },
        {
          onSettled: () => {
            if (next >= cards.length)
              void queryClient.invalidateQueries({ queryKey: reviewQueueKey });
          },
        },
      );
      setAnswers((list) => [...list, { card, rating, durationMs }]);
      setRevealed(false);
      setPosition(next);
    },
    [card, revealed, grade, position, cards.length, queryClient],
  );

  const undoLast = () => {
    const last = answers.at(-1);
    if (!last) return;
    undo.mutate(last.card.card_id, {
      onSuccess: () => {
        setAnswers((list) => list.slice(0, -1));
        setCards((list) => [
          ...list.slice(0, position),
          last.card,
          ...list.slice(position),
        ]);
        setRevealed(true);
      },
    });
  };

  const saveEdits = (detail: VocabularyWordDetail) => {
    setCards((list) =>
      list.map((c, i) => (i === position ? withEdits(c, detail) : c)),
    );
    setEditing(false);
  };

  const toggleRevealed = useCallback(() => setRevealed((shown) => !shown), []);
  const startEditing = useCallback(() => setEditing(true), []);

  return {
    listId,
    list,
    listName: list?.name,
    layout,
    direction,
    changeDirection: writeDirection,
    queue,
    listMissing,
    card,
    cardNumber: answers.length + 1,
    total: answers.length + remaining,
    revealed,
    toggleRevealed,
    reveal: () => setRevealed(true),
    answers,
    answer,
    grading: grade.isPending,
    undoLast,
    undoing: undo.isPending,
    editing: editing && card !== undefined,
    startEditing,
    stopEditing: () => setEditing(false),
    saveEdits,
    practice,
    startPractice: setPractice,
    endPractice: () => setPractice(null),
  };
}

export type ReviewSession = ReturnType<typeof useReviewSession>;
