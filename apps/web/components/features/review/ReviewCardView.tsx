"use client";

import { DEFAULT_CARD_LAYOUT, type CardLayout, type CardSection, type PersonalMeaning, type ReviewCard } from "@linguastream/contracts";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import MarkedSentence from "@/components/features/vocabulary/MarkedSentence";
import type { Direction } from "@/lib/review/intervals";
import { shownOn } from "@/lib/review/layout";
import { personalTranslation, senseRefFor, senseTranslation } from "@/lib/vocabulary/personal";
import { formatTime } from "@/lib/watch/lines";
import { isPicked } from "@/lib/watch/sense";
import { splitToken } from "@/lib/watch/words";
import ClipPlayer from "./ClipPlayer";
import KnownHint from "./KnownHint";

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
          <MarkedSentence text={front.sentence} marks={front.highlight} hidden={hideWord} />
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
        <MarkedSentence text={example.example!} marks={marks} hidden={hideWord} />
      </p>
      <span className="text-xs text-text-3">Dictionary example</span>
    </div>
  );
}

export function personalOfCard(card: ReviewCard): PersonalMeaning {
  return {
    word_id: card.word.id,
    own_translation: card.word.own_translation,
    sense_translations: card.word.sense_translations,
    note: card.word.note,
  };
}

export function cardSenseRef(card: ReviewCard) {
  return senseRefFor(card.entries, card.front?.meaning);
}

function yoursOf(card: ReviewCard) {
  return personalTranslation(personalOfCard(card), cardSenseRef(card), card.entries);
}

export function meaningOf(card: ReviewCard) {
  return yoursOf(card)?.text ?? card.gloss ?? card.ai?.gloss ?? null;
}

const ARTICLES: Record<string, string> = { m: "der", f: "die", n: "das" };

function GrammarBadges({ card }: { card: ReviewCard }) {
  const entry = card.entries[0];
  const pos = entry?.pos ?? card.ai?.pos;
  const gender = entry?.gender ?? card.ai?.gender;
  const badges = [pos, gender && ARTICLES[gender], entry?.plural && `pl. ${entry.plural}`].filter(Boolean);
  if (badges.length === 0) return null;
  return (
    <div data-section="grammar" className="flex flex-wrap gap-1.5">
      {badges.map((badge) => (
        <span key={badge} className="rounded-xs bg-raised px-1.5 py-0.5 text-[11px] text-text-2">
          {badge}
        </span>
      ))}
    </div>
  );
}

export function CardFront({
  card,
  direction,
  layout = DEFAULT_CARD_LAYOUT,
  still = false,
}: {
  card: ReviewCard;
  direction: Direction;
  layout?: CardLayout;
  still?: boolean;
}) {
  if (direction === "meaning")
    return (
      <div className="flex flex-col gap-4">
        <p className="text-2xl font-semibold">{meaningOf(card) ?? "No meaning saved yet"}</p>
        <Sentence card={card} hideWord />
        <span className="text-[13px] text-text-3">Which word is it?</span>
      </div>
    );
  const parts = shownOn(layout, "front").flatMap((section) => {
    if (section === "clip" && card.front)
      return [
        still ? (
          <div
            key="clip"
            data-section="clip"
            className="flex aspect-video items-center justify-center rounded-xl bg-inset font-mono text-xs text-text-3"
          >
            Clip · {formatTime(card.front.start_ms)}–{formatTime(card.front.end_ms)}
          </div>
        ) : (
          <ClipPlayer key={`clip-${card.front.id}`} clip={card.front} />
        ),
      ];
    if (section === "sentence" && (card.front || exampleOf(card)))
      return [<Sentence key="sentence" card={card} hideWord={false} />];
    return [];
  });
  return (
    <div className="flex flex-col gap-4">
      {parts.length > 0 ? (
        parts
      ) : (
        <p lang={card.word.language} className="text-3xl font-bold">
          {card.word.lemma}
        </p>
      )}
      <span className="text-[13px] text-text-3">What does the marked word mean here?</span>
    </div>
  );
}

function BackSection({ card, direction, section }: { card: ReviewCard; direction: Direction; section: CardSection }) {
  if (section === "grammar") return <GrammarBadges card={card} />;
  if (section === "translation")
    return card.front?.translation && direction === "word" ? (
      <p data-section="translation" lang={card.native_language} className="text-base text-text-2">
        {card.front.translation}
      </p>
    ) : null;
  if (section === "note")
    return card.word.note ? (
      <p data-section="note" className="rounded-lg bg-raised px-4 py-3 text-sm text-text-2">
        {card.word.note}
      </p>
    ) : null;
  if (section === "example") {
    const example = card.front ? exampleOf(card) : null;
    return example ? (
      <p data-section="example" className="text-sm leading-[1.45]">
        <span lang={card.word.language}>{example.example}</span>
        {example.example_en && <span className="text-text-3"> — {example.example_en}</span>}
        <span className="ml-2 text-xs text-text-3">Dictionary example</span>
      </p>
    ) : null;
  }
  if (section === "meanings") return <Meanings card={card} />;
  return null;
}

export function CardBack({
  card,
  direction,
  layout = DEFAULT_CARD_LAYOUT,
}: {
  card: ReviewCard;
  direction: Direction;
  layout?: CardLayout;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <b lang={card.word.language} className="text-[30px] leading-tight">
        {card.word.lemma}
      </b>
      {direction === "meaning" && card.front && <Sentence card={card} hideWord={false} />}
      {meaningOf(card) && (
        <p className="text-lg">
          {meaningOf(card)}
          {yoursOf(card) && <span className="ml-2 text-xs text-text-3">your translation</span>}
        </p>
      )}
      {shownOn(layout, "back").map((section) => (
        <BackSection key={section} card={card} direction={direction} section={section} />
      ))}
      <CardLinks card={card} />
    </div>
  );
}

function Meanings({ card }: { card: ReviewCard }) {
  return (
    <>
      <ol data-section="meanings" className="flex flex-col gap-2">
        {card.entries.flatMap((entry, e) =>
          entry.senses.map((sense, s) => {
            const here = isPicked(card.front?.meaning, entry.word, entry.pos, s);
            const yours = senseTranslation(
              personalOfCard(card),
              { entry_word: entry.word, entry_pos: entry.pos, sense_index: s },
              card.entries,
            );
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
              {yours && (
                <span className="text-sm">
                  {yours.text} <span className="text-xs text-text-3">your translation</span>
                </span>
              )}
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
    </>
  );
}

function CardLinks({ card }: { card: ReviewCard }) {
  return (
    <>
      {(card.front?.video_id || card.connections > 0 || card.known_hint) && (
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-3">
          {card.front?.video_id && (
            <Link
              href={`/watch/${card.front.video_id}?t=${card.front.start_ms}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-raised px-2.5 py-1.5 text-foreground transition-colors hover:bg-raised-2 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" /> Open in video
            </Link>
          )}
          {card.connections > 0 && (
            <Link href={`/dashboard/vocabulary/${card.word.id}/connections`} className="text-accent-text hover:underline">
              {card.connections > 1 ? `Saved from ${card.connections} places` : "All places"}
            </Link>
          )}
          <KnownHint card={card} />
        </div>
      )}
    </>
  );
}
