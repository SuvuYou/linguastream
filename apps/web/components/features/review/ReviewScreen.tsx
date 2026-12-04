"use client";

import type { ReviewCard, ReviewRating } from "@linguastream/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useLists } from "@/hooks/useLists";
import { reviewQueueKey, useGradeCard, useReviewQueue, useUndoGrade } from "@/hooks/useReview";
import { ApiRequestError } from "@/lib/api/client";
import {
  RATINGS,
  formatInterval,
  readDirection,
  subscribeDirection,
  writeDirection,
  type Direction,
} from "@/lib/review/intervals";
import { cn } from "@/lib/utils";
import CardEditor, { withEdits } from "./CardEditor";
import { CardBack, CardFront } from "./ReviewCardView";

interface Answer {
  card: ReviewCard;
  rating: ReviewRating;
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

function DirectionToggle({ value, onChange }: { value: Direction; onChange(next: Direction): void }) {
  const options: [Direction, string][] = [
    ["word", "German → meaning"],
    ["meaning", "Meaning → German"],
  ];
  return (
    <ToggleGroup
      type="single"
      className="text-[13px]"
      aria-label="Direction"
      value={value}
      onValueChange={(next) => next && onChange(next as Direction)}
    >
      {options.map(([direction, label]) => (
        <ToggleGroupItem key={direction} value={direction}>
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

function AllWords() {
  return (
    <Button asChild variant="secondary">
      <Link href="/dashboard/study">Review all words</Link>
    </Button>
  );
}

function Summary({
  answers,
  onUndo,
  undoing,
  inList,
}: {
  answers: Answer[];
  onUndo(): void;
  undoing: boolean;
  inList: boolean;
}) {
  const last = answers.at(-1);
  if (answers.length === 0 && inList)
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6">
        <h2 className="text-xl font-semibold">Nothing due in this list</h2>
        <p className="text-sm text-text-2">Its words come back here when they are due.</p>
        <AllWords />
      </section>
    );
  if (answers.length === 0)
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6">
        <h2 className="text-xl font-semibold">Nothing to review right now</h2>
        <p className="text-sm text-text-2">Save words while you watch; they show up here the moment you save them.</p>
        <Button asChild>
          <Link href="/dashboard/personal">Go to your library</Link>
        </Button>
      </section>
    );
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-panel p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl font-semibold">Session done</h2>
        {last && (
          <Button variant="secondary" onClick={onUndo} disabled={undoing}>
            <RotateCcw className="size-4" aria-hidden="true" /> Undo last answer:{" "}
            <b lang={last.card.word.language}>{last.card.word.lemma}</b> →{" "}
            {RATINGS[last.rating - 1]!.label}
          </Button>
        )}
      </div>
      <p className="text-sm text-text-2">
        You reviewed <b className="font-mono text-foreground">{answers.length}</b>{" "}
        {answers.length === 1 ? "card" : "cards"}.
      </p>
      <dl className="grid grid-cols-4 gap-2">
        {RATINGS.map(({ rating, label }) => (
          <div key={rating} className="flex flex-col gap-1 rounded-lg bg-raised px-4 py-3">
            <dt className="text-xs text-text-3">{label}</dt>
            <dd className="font-mono text-lg">{answers.filter((a) => a.rating === rating).length}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary">
          <Link href="/dashboard/personal">Back to your library</Link>
        </Button>
        {inList && <AllWords />}
      </div>
    </section>
  );
}

export default function ReviewScreen({ listId }: { listId?: string }) {
  const queryClient = useQueryClient();
  const queue = useReviewQueue(listId);
  const lists = useLists(Boolean(listId));
  const listName = listId ? lists.data?.lists.find((list) => list.id === listId)?.name : undefined;
  const listMissing = queue.error instanceof ApiRequestError && queue.error.status === 404;
  const grade = useGradeCard();
  const undo = useUndoGrade();
  const [cards, setCards] = useState<ReviewCard[]>([]);
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [editing, setEditing] = useState(false);
  const direction = useSyncExternalStore<Direction>(subscribeDirection, readDirection, () => "word");
  const [loadedAt, setLoadedAt] = useState<unknown>(null);
  const shownAt = useRef(0);

  if (queue.data && queue.data !== loadedAt) {
    setLoadedAt(queue.data);
    setCards((current) => [...current.slice(0, position), ...queue.data.cards]);
  }

  const card = cards[position];
  const remaining = queue.data ? Math.max(queue.data.due_count - answers.length, cards.length - position) : 0;

  useEffect(() => {
    shownAt.current = performance.now();
  }, [card?.card_id]);

  const answer = useCallback(
    (rating: ReviewRating) => {
      if (!card || !revealed) return;
      const next = position + 1;
      grade.mutate(
        { cardId: card.card_id, rating, durationMs: Math.round(performance.now() - shownAt.current) },
        {
          onSettled: () => {
            if (next >= cards.length) void queryClient.invalidateQueries({ queryKey: reviewQueueKey });
          },
        },
      );
      setAnswers((list) => [...list, { card, rating }]);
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
        setCards((list) => [...list.slice(0, position), last.card, ...list.slice(position)]);
        setRevealed(true);
      },
    });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (editing || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target))
        return;
      if ((event.key === "e" || event.key === "E") && card) {
        event.preventDefault();
        setEditing(true);
      } else if (event.key === " " && card) {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        setRevealed((shown) => !shown);
      } else if (/^[1-4]$/.test(event.key)) {
        answer(Number(event.key) as ReviewRating);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, answer, editing]);

  const saveEdits = (detail: Parameters<typeof withEdits>[1]) => {
    setCards((list) => list.map((c, i) => (i === position ? withEdits(c, detail) : c)));
    setEditing(false);
  };

  const changeDirection = (next: Direction) => writeDirection(next);

  const now = new Date();
  return (
    <div className="mx-auto flex max-w-[860px] flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-[26px] font-bold">
          Review
          {listName && <span className="font-normal text-text-3"> · {listName}</span>}
        </h1>
        {card && (
          <span className="text-[13px] text-text-3">
            <span className="font-mono">{answers.length + 1}</span> of{" "}
            <span className="font-mono">{answers.length + remaining}</span>
          </span>
        )}
        <DirectionToggle value={direction} onChange={changeDirection} />
      </div>

      {listMissing ? (
        <section role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6">
          <h2 className="text-xl font-semibold">List not found</h2>
          <p className="text-sm text-text-2">It may have been deleted.</p>
          <AllWords />
        </section>
      ) : queue.isError && !card ? (
        <p role="alert" className="rounded-lg bg-raised px-4 py-3 text-sm text-text-2">
          Couldn&apos;t load your cards.{" "}
          <Button variant="link" className="h-auto p-0 text-sm text-accent-text underline" onClick={() => void queue.refetch()}>
            Try again
          </Button>
        </p>
      ) : !card && (queue.isPending || queue.isFetching || grade.isPending) ? (
        <div className="flex flex-col gap-3" aria-hidden="true">
          <Skeleton className="aspect-video w-full rounded-xl" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      ) : !card ? (
        <Summary answers={answers} onUndo={undoLast} undoing={undo.isPending} inList={Boolean(listId)} />
      ) : (
        <>
          {!editing && (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)} className="-mb-2 self-end text-text-2">
              <Pencil className="size-3.5" aria-hidden="true" /> Edit card
              <Kbd className="ml-1 border-current/30 text-current">E</Kbd>
            </Button>
          )}
          <article aria-label={`Card ${answers.length + 1}`} className="flex flex-col gap-4 rounded-2xl bg-panel p-5">
            {editing ? (
              <CardEditor card={card} onSaved={saveEdits} onCancel={() => setEditing(false)} />
            ) : (
              <>
                <CardFront key={`front-${card.card_id}`} card={card} direction={direction} />
                {revealed && <CardBack card={card} direction={direction} />}
              </>
            )}
          </article>
          {editing ? null : revealed ? (
            <div className="grid grid-cols-4 gap-2 @max-[600px]:grid-cols-2" role="group" aria-label="How well did you know it?">
              {RATINGS.map(({ rating, key, label }) => (
                <Button
                  key={rating}
                  variant={rating === 3 ? "default" : "secondary"}
                  onClick={() => answer(rating)}
                  className={cn(
                    "h-14 flex-col gap-0.5 rounded-xl font-semibold",
                    rating === 3 ? "hover:bg-primary/90" : "bg-raised-2 text-foreground hover:bg-raised-2/80",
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
            <Button size="lg" onClick={() => setRevealed(true)} className="self-center">
              Show answer <Kbd className="ml-1 border-current/30 text-current">Space</Kbd>
            </Button>
          )}
          {answers.length > 0 && (
            <Button variant="ghost" size="sm" onClick={undoLast} disabled={undo.isPending} className="self-start text-text-3">
              <RotateCcw className="size-3.5" aria-hidden="true" /> Undo last answer
            </Button>
          )}
        </>
      )}
    </div>
  );
}
