"use client";

import type { ReviewRating } from "@linguastream/contracts";
import { useEffect } from "react";
import { hasModifier, isTyping } from "@/lib/review/keys";
import type { ReviewSession } from "./useReviewSession";

export function useReviewShortcuts({
  card,
  answer,
  startEditing,
  toggleRevealed,
}: Pick<ReviewSession, "card" | "answer" | "startEditing" | "toggleRevealed">) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        hasModifier(event) ||
        isTyping(event.target)
      )
        return;
      if ((event.key === "e" || event.key === "E") && card) {
        event.preventDefault();
        startEditing();
      } else if (event.key === " " && card) {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        toggleRevealed();
      } else if (/^[1-4]$/.test(event.key)) {
        answer(Number(event.key) as ReviewRating);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, answer, startEditing, toggleRevealed]);
}
