import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import type { ApiError, UpdateVocabularyWord, VocabularyWordDetail } from "@linguastream/contracts";
import { personalOf, sameSense, senseTranslationsOf, toPlace } from "./places";
import { VocabularyRepository, type WordChanges } from "./vocabulary.repository";

@Injectable()
export class VocabularyWordService {
  constructor(@Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository) {}

  async get(userId: string, wordId: string): Promise<VocabularyWordDetail | null> {
    const row = await this.vocabulary.word(userId, wordId);
    if (!row) return null;
    return {
      ...personalOf(row),
      language: row.language,
      lemma: row.lemma,
      status: row.status,
      front_connection_id: row.frontConnectionId,
      places: row.places.map((place) => toPlace(place, row.lemma)),
      places_total: row.placesTotal,
    };
  }

  async update(userId: string, wordId: string, body: UpdateVocabularyWord): Promise<VocabularyWordDetail | null> {
    const row = await this.vocabulary.word(userId, wordId);
    if (!row) return null;
    if (body.front_connection_id && !(await this.vocabulary.hasConnection(wordId, body.front_connection_id)))
      throw new BadRequestException({ error: "That place is not saved for this word" } satisfies ApiError);
    const changes: WordChanges = {};
    if (body.own_translation !== undefined) changes.ownTranslation = body.own_translation || null;
    if (body.note !== undefined) changes.note = body.note || null;
    if (body.front_connection_id !== undefined) changes.frontConnectionId = body.front_connection_id;
    if (body.sense_translation) {
      const { text, ...sense } = body.sense_translation;
      const others = senseTranslationsOf(row.senseTranslations).filter((t) => !sameSense(t, sense));
      changes.senseTranslations = text ? [...others, { ...sense, text }] : others;
    }
    await this.vocabulary.update(wordId, changes);
    return this.get(userId, wordId);
  }
}
