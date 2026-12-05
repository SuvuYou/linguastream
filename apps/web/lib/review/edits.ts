import type { ReviewCard, VocabularyWordDetail } from "@linguastream/contracts";

export function withEdits(
  card: ReviewCard,
  detail: VocabularyWordDetail,
): ReviewCard {
  const pinned =
    detail.front_connection_id &&
    detail.places.find((p) => p.id === detail.front_connection_id);
  return {
    ...card,
    word: {
      ...card.word,
      own_translation: detail.own_translation,
      sense_translations: detail.sense_translations,
      note: detail.note,
    },
    front: pinned || card.front,
  };
}
