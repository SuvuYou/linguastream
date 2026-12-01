"use client";

import type { ReviewCard } from "@linguastream/contracts";
import { Fragment } from "react";
import { isPicked } from "@/lib/watch/sense";
import { splitToken } from "@/lib/watch/words";
import type { Direction } from "@/lib/review/intervals";
import ClipPlayer from "./ClipPlayer";

function Marked({ text, marks, hidden }: { text: string; marks: readonly string[]; hidden?: boolean }) {
  const words = text.split(/(\s+)/);
  return words.map((token, i) => {
    if (!marks.includes(token)) return <Fragment key={i}>{token}</Fragment>;
    const { before, core, after } = splitToken(token);
    return (
      <Fragment key={i}>
        {before}
        <mark
          className={
            hidden
              ? "rounded-xs bg-raised-2 px-1 text-transparent select-none"
              : "rounded-xs bg-primary px-1 text-primary-foreground"
          }
        >
          {hidden ? core.replace(/./g, "•") : core}
        </mark>
        {after}
      </Fragment>
    );
  });
}

function exampleOf(card: ReviewCard) {
  for (const entry of card.entries)
    for (const sense of entry.senses) if (sense.example) return sense;
  return null;
}

function Sentence({ card, hideWord }: { card: ReviewCard; hideWord: boolean }) {
  const { front } = card;
  if (front)
    return (
      <div className="flex flex-col gap-1">
        <p lang={card.word.language} className="text-xl leading-relaxed font-semibold">
          <Marked text={front.sentence} marks={front.highlight} hidden={hideWord} />
        </p>
        {front.translation && hideWord && (
          <p lang={card.native_language} className="text-base text-text-2">
            {front.translation}
          </p>
        )}
      </div>
    );
  const example = exampleOf(card);
  if (!example) return null;
  const marks = example.example!.split(/\s+/).filter((t) => splitToken(t).core.toLowerCase() === card.word.lemma.toLowerCase());
  return (
    <div className="flex flex-col gap-1">
      <p lang={card.word.language} className="text-xl leading-relaxed font-semibold">
        <Marked text={example.example!} marks={marks} hidden={hideWord} />
      </p>
      <span className="text-xs text-text-3">Dictionary example</span>
    </div>
  );
}

function meaningOf(card: ReviewCard) {
  return card.word.own_translation ?? card.gloss ?? card.ai?.gloss ?? null;
}

export function CardFront({ card, direction }: { card: ReviewCard; direction: Direction }) {
  if (direction === "meaning")
    return (
      <div className="flex flex-col gap-4">
        <p className="text-2xl font-semibold">{meaningOf(card) ?? "No meaning saved yet"}</p>
        <Sentence card={card} hideWord />
        <span className="text-[13px] text-text-3">Which word is it?</span>
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      {card.front && <ClipPlayer key={card.front.id} clip={card.front} />}
      {card.front || exampleOf(card) ? (
        <Sentence card={card} hideWord={false} />
      ) : (
        <p lang={card.word.language} className="text-3xl font-bold">
          {card.word.lemma}
        </p>
      )}
      <span className="text-[13px] text-text-3">What does the marked word mean here?</span>
    </div>
  );
}

export function CardBack({ card, direction }: { card: ReviewCard; direction: Direction }) {
  const pos = card.entries[0]?.pos ?? card.ai?.pos;
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-baseline gap-2.5">
        <b lang={card.word.language} className="text-[30px] leading-tight">
          {card.word.lemma}
        </b>
        {pos && <span className="rounded-xs bg-raised px-1.5 py-0.5 text-[11px] text-text-2">{pos}</span>}
      </div>
      {direction === "meaning" && card.front && <Sentence card={card} hideWord={false} />}
      {meaningOf(card) && (
        <p className="text-lg">
          {meaningOf(card)}
          {card.word.own_translation && <span className="ml-2 text-xs text-text-3">your translation</span>}
        </p>
      )}
      {card.front?.translation && direction === "word" && (
        <p lang={card.native_language} className="text-base text-text-2">
          {card.front.translation}
        </p>
      )}
      {card.word.note && <p className="rounded-lg bg-raised px-4 py-3 text-sm text-text-2">{card.word.note}</p>}
      <ol className="flex flex-col gap-2">
        {card.entries.flatMap((entry, e) =>
          entry.senses.map((sense, s) => {
            const here = isPicked(card.front?.meaning, entry.word, entry.pos, s);
            return (
            <li
              key={`${e}-${s}`}
              className={`flex flex-col gap-1 rounded-lg px-4 py-3 ${here ? "bg-[var(--cur-row)] ring-1 ring-[var(--a45)]" : "bg-raised"}`}
            >
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-xs text-text-3">{s + 1}</span>
                <b className="text-base">{sense.gloss}</b>
                {card.entries.length > 1 && s === 0 && (
                  <span className="text-xs text-text-3">{entry.pos}</span>
                )}
                {here && (
                  <span className="ml-auto shrink-0 rounded-xs bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                    In this clip
                  </span>
                )}
              </span>
              {sense.example && (
                <span className="text-sm leading-[1.45]">
                  <span lang={card.word.language}>{sense.example}</span>
                  {sense.example_en && <span className="text-text-3"> — {sense.example_en}</span>}
                </span>
              )}
            </li>
            );
          }),
        )}
      </ol>
      {card.entries.length === 0 && card.ai && card.ai.parts.length > 1 && (
        <p lang={card.word.language} className="text-sm text-text-3">
          {card.ai.parts.join(" + ")} · written by AI
        </p>
      )}
      {card.connections > 1 && (
        <span className="text-[13px] text-text-3">Saved from {card.connections} places</span>
      )}
    </div>
  );
}
