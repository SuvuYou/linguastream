"use client";

import type { ReviewCard } from "@linguastream/contracts";
import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useDueTomorrow } from "@/hooks/useReview";
import { RATINGS } from "@/lib/review/intervals";
import {
  formatDuration,
  missedCards,
  ratingCounts,
  timeSpent,
  type SessionAnswer,
} from "@/lib/review/summary";
import { meaningOf } from "./ReviewCardView";

const RATING_BAR = [
  "bg-unknown",
  "bg-learning",
  "bg-known",
  "bg-primary",
] as const;

export function AllWords() {
  return (
    <Button asChild variant="secondary">
      <Link href="/dashboard/study">Review all words</Link>
    </Button>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl bg-raised p-4">
      <b className="font-mono text-[26px] font-semibold">{value}</b>
      <span className="text-[13px] text-text-3">{label}</span>
    </div>
  );
}

export default function ReviewSummary({
  answers,
  onUndo,
  undoing,
  listId,
  onPractice,
}: {
  answers: SessionAnswer[];
  onUndo(): void;
  undoing: boolean;
  listId?: string;
  onPractice(cards: ReviewCard[]): void;
}) {
  const last = answers.at(-1);
  const inList = Boolean(listId);
  const tomorrow = useDueTomorrow(listId, answers.length > 0);
  if (answers.length === 0 && inList)
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6">
        <h2 className="text-xl font-semibold">Nothing due in this list</h2>
        <p className="text-sm text-text-2">
          Its words come back here when they are due.
        </p>
        <AllWords />
      </section>
    );
  if (answers.length === 0)
    return (
      <section className="flex flex-col items-start gap-3 rounded-2xl bg-panel p-6">
        <h2 className="text-xl font-semibold">Nothing to review right now</h2>
        <p className="text-sm text-text-2">
          Save words while you watch; they show up here the moment you save
          them.
        </p>
        <Button asChild>
          <Link href="/dashboard/personal">Go to your library</Link>
        </Button>
      </section>
    );
  const counts = ratingCounts(answers);
  const missed = missedCards(answers);
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-panel p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl font-semibold">Session done</h2>
        {last && (
          <Button variant="secondary" onClick={onUndo} disabled={undoing}>
            <RotateCcw className="size-4" aria-hidden="true" /> Undo last
            answer: <b lang={last.card.word.language}>{last.card.word.lemma}</b>{" "}
            → {RATINGS[last.rating - 1]!.label}
          </Button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3 max-[560px]:grid-cols-1">
        <Stat
          value={answers.length}
          label={answers.length === 1 ? "card reviewed" : "cards reviewed"}
        />
        <Stat value={formatDuration(timeSpent(answers))} label="time spent" />
        <Stat value={tomorrow.data?.due_count ?? "–"} label="due tomorrow" />
      </div>
      <div className="flex flex-col gap-2.5 rounded-2xl bg-raised p-4">
        <span className="text-[13px] text-text-2">How you answered</span>
        <div
          aria-hidden="true"
          className="flex h-2.5 gap-0.5 overflow-hidden rounded-[5px]"
        >
          {counts.map((n, k) =>
            n > 0 ? (
              <span
                key={k}
                style={{ width: `${(n / answers.length) * 100}%` }}
                className={RATING_BAR[k]}
              />
            ) : null,
          )}
        </div>
        <ul
          aria-label="Answers"
          className="flex flex-wrap gap-4 text-[13px] text-text-2"
        >
          {RATINGS.map(({ rating, label }, k) => (
            <li key={rating}>
              {label} <span className="font-mono">{counts[k]}</span>
            </li>
          ))}
        </ul>
      </div>
      {missed.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl bg-raised p-4">
          <span className="text-[13px] text-text-2">Words you missed</span>
          <ul aria-label="Words you missed" className="flex flex-col">
            {missed.map((card) => (
              <li
                key={card.card_id}
                className="flex gap-2.5 border-t border-border py-1 text-sm"
              >
                <b lang={card.word.language}>{card.word.lemma}</b>
                <span className="text-text-3">{meaningOf(card)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {missed.length > 0 && (
          <Button onClick={() => onPractice(missed)}>
            Review the{" "}
            {missed.length === 1 ? "missed word" : `${missed.length} missed`}{" "}
            again
          </Button>
        )}
        <Button asChild variant="secondary">
          <Link href="/dashboard/personal">Back to your library</Link>
        </Button>
        {inList && <AllWords />}
      </div>
    </section>
  );
}
