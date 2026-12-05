"use client";

import { Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { useReviewShortcuts } from "@/hooks/useReviewShortcuts";
import { RATINGS, formatInterval } from "@/lib/review/intervals";
import { cn } from "@/lib/utils";
import DirectionToggle from "./DirectionToggle";
import PracticeRound from "./PracticeRound";
import { CardBack, CardFront } from "./ReviewCardView";
import { useReviewSessionContext } from "./ReviewSessionContext";
import ReviewSummary, { AllWords } from "./ReviewSummary";

export default function ReviewScreen() {
  const session = useReviewSessionContext();
  const {
    listId,
    listName,
    layout,
    direction,
    changeDirection,
    queue,
    listMissing,
    card,
    cardNumber,
    total,
    revealed,
    reveal,
    answers,
    answer,
    grading,
    undoLast,
    undoing,
    startEditing,
    practice,
    startPractice,
    endPractice,
  } = session;
  useReviewShortcuts(session);

  const now = new Date();
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-[26px] font-bold">
          Review
          {listName && (
            <span className="font-normal text-text-3"> · {listName}</span>
          )}
        </h1>
        {card && (
          <span className="text-[13px] text-text-3">
            <span className="font-mono">{cardNumber}</span> of{" "}
            <span className="font-mono">{total}</span>
          </span>
        )}
        <DirectionToggle value={direction} onChange={changeDirection} />
      </div>

      {listMissing ? (
        <section
          role="alert"
          className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6"
        >
          <h2 className="text-xl font-semibold">List not found</h2>
          <p className="text-sm text-text-2">It may have been deleted.</p>
          <AllWords />
        </section>
      ) : queue.isError && !card ? (
        <p
          role="alert"
          className="rounded-lg bg-raised px-4 py-3 text-sm text-text-2"
        >
          Couldn&apos;t load your cards.{" "}
          <Button
            variant="link"
            className="h-auto p-0 text-sm text-accent-text underline"
            onClick={() => void queue.refetch()}
          >
            Try again
          </Button>
        </p>
      ) : !card && (queue.isPending || queue.isFetching || grading) ? (
        <div className="flex flex-col gap-3" aria-hidden="true">
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      ) : !card && practice ? (
        <PracticeRound
          cards={practice}
          direction={direction}
          layout={layout}
          onEnd={endPractice}
        />
      ) : !card ? (
        <ReviewSummary
          answers={answers}
          onUndo={undoLast}
          undoing={undoing}
          listId={listId}
          onPractice={startPractice}
        />
      ) : (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={startEditing}
            className="-mb-2 self-end text-text-2"
          >
            <Pencil className="size-3.5" aria-hidden="true" /> Edit card
            <Kbd className="ml-1 border-current/30 text-current">E</Kbd>
          </Button>
          <article
            aria-label={`Card ${cardNumber}`}
            className="flex flex-col gap-4 rounded-2xl bg-panel p-5"
          >
            <CardFront
              key={`front-${card.card_id}`}
              card={card}
              direction={direction}
              layout={layout}
            />
            {revealed && (
              <CardBack card={card} direction={direction} layout={layout} />
            )}
          </article>
          {revealed ? (
            <div
              className="grid grid-cols-4 gap-2 @max-[600px]:grid-cols-2"
              role="group"
              aria-label="How well did you know it?"
            >
              {RATINGS.map(({ rating, key, label }) => (
                <Button
                  key={rating}
                  variant={rating === 3 ? "default" : "secondary"}
                  onClick={() => answer(rating)}
                  className={cn(
                    "h-14 flex-col gap-0.5 rounded-xl font-semibold",
                    rating === 3
                      ? "hover:bg-primary/90"
                      : "bg-raised-2 text-foreground hover:bg-raised-2/80",
                  )}
                >
                  {label}
                  <span className="font-mono text-[11px] font-normal opacity-80">
                    {formatInterval(card.next[key], now)} · {rating}
                  </span>
                </Button>
              ))}
            </div>
          ) : (
            <Button size="lg" onClick={reveal} className="self-center">
              Show answer{" "}
              <Kbd className="ml-1 border-current/30 text-current">Space</Kbd>
            </Button>
          )}
          {answers.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={undoLast}
              disabled={undoing}
              className="self-start text-text-3"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" /> Undo last
              answer
            </Button>
          )}
        </>
      )}
    </div>
  );
}
