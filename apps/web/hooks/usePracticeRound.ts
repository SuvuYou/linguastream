"use client";

import type { ReviewCard } from "@linguastream/contracts";
import { useCallback, useEffect, useState } from "react";
import { isTyping } from "@/lib/review/keys";

export function usePracticeRound(cards: ReviewCard[]) {
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = cards[position];
  const reveal = useCallback(() => setRevealed(true), []);
  const next = useCallback(() => {
    setRevealed(false);
    setPosition((p) => p + 1);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        !card ||
        event.key !== " " ||
        event.defaultPrevented ||
        isTyping(event.target) ||
        event.target instanceof HTMLButtonElement
      )
        return;
      event.preventDefault();
      if (revealed) next();
      else reveal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, revealed, next, reveal]);

  return {
    card,
    position,
    revealed,
    reveal,
    next,
    last: position + 1 >= cards.length,
  };
}
