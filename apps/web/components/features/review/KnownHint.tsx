"use client";

import type { ReviewCard } from "@linguastream/contracts";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useMarkKnown, useSnoozeKnownHint } from "@/hooks/useReview";

export default function KnownHint({ card }: { card: ReviewCard }) {
  const mark = useMarkKnown();
  const snooze = useSnoozeKnownHint();
  const [hidden, setHidden] = useState(false);
  if (!card.known_hint || hidden) return null;
  if (mark.isSuccess)
    return (
      <span role="status" className="ml-auto text-[13px] text-text-2">
        Marked as known.
      </span>
    );
  const failed = mark.isError || snooze.isError;
  return (
    <span className="ml-auto flex flex-wrap items-center gap-2 text-[13px] text-text-2">
      {failed ? (
        <span role="alert">Couldn&apos;t save that. Try again.</span>
      ) : (
        <span>You have answered this one right {card.known_hint.streak} times.</span>
      )}
      <Button
        size="sm"
        variant="secondary"
        disabled={mark.isPending || snooze.isPending}
        onClick={() => mark.mutate({ language: card.word.language, lemma: card.word.lemma })}
      >
        Mark as known
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={mark.isPending || snooze.isPending}
        onClick={() => snooze.mutate(card.card_id, { onSuccess: () => setHidden(true) })}
      >
        Not yet
      </Button>
    </span>
  );
}
