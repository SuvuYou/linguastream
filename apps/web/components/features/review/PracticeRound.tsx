"use client";

import type { CardLayout, ReviewCard } from "@linguastream/contracts";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { usePracticeRound } from "@/hooks/usePracticeRound";
import type { Direction } from "@/lib/review/intervals";
import { CardBack, CardFront } from "./ReviewCardView";

export default function PracticeRound({
  cards,
  direction,
  layout,
  onEnd,
}: {
  cards: ReviewCard[];
  direction: Direction;
  layout: CardLayout;
  onEnd(): void;
}) {
  const { card, position, revealed, reveal, next, last } =
    usePracticeRound(cards);

  if (!card)
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6">
        <h2 className="text-xl font-semibold">Practice done</h2>
        <p className="text-sm text-text-2">
          These words still come back when they are due.
        </p>
        <Button variant="secondary" onClick={onEnd}>
          Back to the summary
        </Button>
      </section>
    );
  return (
    <>
      <p className="text-[13px] text-text-3">
        Practice · <span className="font-mono">{position + 1}</span> of{" "}
        <span className="font-mono">{cards.length}</span> · answers don&apos;t
        change the schedule
      </p>
      <article
        aria-label={`Practice card ${position + 1}`}
        className="flex flex-col gap-4 rounded-2xl bg-panel p-5"
      >
        <CardFront
          key={`practice-${card.card_id}`}
          card={card}
          direction={direction}
          layout={layout}
        />
        {revealed && (
          <CardBack card={card} direction={direction} layout={layout} />
        )}
      </article>
      <div className="flex justify-center gap-2">
        {revealed ? (
          <Button size="lg" onClick={next}>
            {last ? "Finish" : "Next"}{" "}
            <Kbd className="ml-1 border-current/30 text-current">Space</Kbd>
          </Button>
        ) : (
          <Button size="lg" onClick={reveal}>
            Show answer{" "}
            <Kbd className="ml-1 border-current/30 text-current">Space</Kbd>
          </Button>
        )}
        <Button size="lg" variant="ghost" onClick={onEnd}>
          Stop practising
        </Button>
      </div>
    </>
  );
}
