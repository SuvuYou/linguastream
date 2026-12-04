import { Inject, Injectable } from "@nestjs/common";
import {
  type KnownHintSnoozed,
  type ReviewCard,
  type ReviewGrade,
  type ReviewGraded,
  type ReviewQueue,
  type ReviewUpcoming,
  UPCOMING_MAX_DAYS,
} from "@linguastream/contracts";
import { DictionaryRepository, glossKey } from "../dictionary/dictionary.repository";
import { glossKeyOf, packWord, pickEntry, type EntrySummary } from "../dictionary/word-pack";
import { senseTranslationsOf, toPlace } from "../vocabulary/places";
import { KNOWN_HINT_SNOOZE, knownHint } from "./known-hint";
import { ReviewRepository, type DueCard } from "./review.repository";
import { ReviewScheduler } from "./scheduler";

export const CLOCK = Symbol("CLOCK");
export const RANDOM = Symbol("RANDOM");

export type Clock = () => Date;
export type Random = () => number;

@Injectable()
export class ReviewService {
  constructor(
    @Inject(ReviewRepository) private readonly reviews: ReviewRepository,
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(ReviewScheduler) private readonly scheduler: ReviewScheduler,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RANDOM) private readonly random: Random,
  ) {}

  async queue(userId: string, limit: number, listId?: string): Promise<ReviewQueue | null> {
    if (listId && !(await this.reviews.ownsList(userId, listId))) return null;
    const now = this.clock();
    const [due, dueCount] = await Promise.all([
      this.reviews.dueCards(userId, now, limit, listId),
      this.reviews.dueCount(userId, now, listId),
    ]);
    const streaks = await this.reviews.streaks(userId, due.map((card) => card.id));
    const cards = await Promise.all(due.map((card) => this.toCard(card, now, streaks.get(card.id) ?? 0)));
    return { cards, due_count: dueCount };
  }

  async upcoming(userId: string, until: Date, listId?: string): Promise<ReviewUpcoming | "out-of-range" | null> {
    const now = this.clock();
    const days = (until.getTime() - now.getTime()) / 86_400_000;
    if (days <= 0 || days > UPCOMING_MAX_DAYS) return "out-of-range";
    if (listId && !(await this.reviews.ownsList(userId, listId))) return null;
    return { due_count: await this.reviews.dueCount(userId, until, listId) };
  }

  async snoozeKnownHint(userId: string, cardId: string): Promise<KnownHintSnoozed | null> {
    const state = await this.reviews.hintState(userId, cardId);
    if (!state) return null;
    const streak = (await this.reviews.streaks(userId, [cardId])).get(cardId) ?? 0;
    if (!knownHint(state, streak)) return null;
    const after = streak + KNOWN_HINT_SNOOZE;
    await this.reviews.snoozeKnownHint(userId, cardId, after);
    return { known_hint_after: after };
  }

  async grade(userId: string, cardId: string, grade: ReviewGrade): Promise<ReviewGraded | null> {
    const before = await this.reviews.cardForUser(userId, cardId);
    if (!before) return null;
    const now = this.clock();
    const after = this.scheduler.next(before, now, grade.rating);
    await this.reviews.grade({
      cardId,
      before,
      after,
      rating: grade.rating,
      durationMs: grade.duration_ms ?? null,
      reviewedAt: now,
    });
    return {
      card_id: cardId,
      state: after.state,
      due: after.due.toISOString(),
      scheduled_days: after.scheduledDays,
      due_count: await this.reviews.dueCount(userId, now),
    };
  }

  async undo(userId: string, cardId: string): Promise<ReviewGraded | null> {
    const last = await this.reviews.lastLog(userId, cardId);
    if (!last) return null;
    await this.reviews.undo(cardId, last.id, last.before);
    return {
      card_id: cardId,
      state: last.before.state,
      due: last.before.due.toISOString(),
      scheduled_days: last.before.scheduledDays,
      due_count: await this.reviews.dueCount(userId, this.clock()),
    };
  }

  private async toCard(card: DueCard, now: Date, streak: number): Promise<ReviewCard> {
    const { word } = card;
    const entries = await this.dictionary.fullEntries(word.language, word.lemma);
    const summaries: EntrySummary[] = entries.map((entry) => ({
      word: entry.word,
      pos: entry.pos,
      gender: entry.gender,
      plural: entry.plural,
      flags: entry.flags,
      senseCount: entry.senses.length,
      firstGloss: entry.senses[0]?.gloss || null,
      firstExample: entry.senses[0]?.example ?? null,
    }));
    const entry = pickEntry(word.lemma, summaries);
    const [translations, aiWords] = await Promise.all([
      entry && word.nativeLanguage !== "en"
        ? this.dictionary.glossTranslations(word.language, word.nativeLanguage, [glossKeyOf(entry)])
        : new Map<string, string>(),
      entry ? new Map() : this.dictionary.aiWords(word.language, word.nativeLanguage, [word.lemma]),
    ]);
    const ai = aiWords.get(word.lemma) ?? null;
    const packed = packWord(
      {
        lemma: word.lemma,
        count: 0,
        entry,
        translation: entry ? (translations.get(glossKey(glossKeyOf(entry))) ?? null) : null,
        ai,
        rank: null,
        status: word.status,
      },
      word.nativeLanguage,
    );
    const pick =
      card.frontConnection ??
      (word.connections.length ? word.connections[Math.floor(this.random() * word.connections.length)]! : null);
    return {
      card_id: card.id,
      state: card.state,
      due: card.due.toISOString(),
      reps: card.reps,
      lapses: card.lapses,
      word: {
        id: word.id,
        language: word.language,
        lemma: word.lemma,
        status: word.status,
        own_translation: word.ownTranslation,
        sense_translations: senseTranslationsOf(word.senseTranslations),
        note: word.note,
      },
      native_language: word.nativeLanguage,
      front: pick && toPlace(pick, word.lemma),
      connections: word.connectionCount,
      gloss: packed.gloss,
      gloss_language: packed.gloss_language,
      entries: [...entries.filter((e) => e.word === word.lemma), ...entries.filter((e) => e.word !== word.lemma)],
      ai,
      next: this.scheduler.preview(card, now),
      known_hint: knownHint({ status: word.status, scheduledDays: card.scheduledDays, knownHintAfter: card.knownHintAfter }, streak),
    };
  }
}
