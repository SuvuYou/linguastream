"use client";

import type { ReviewCard, VocabularyWordDetail } from "@linguastream/contracts";
import { Skeleton } from "@/components/ui/skeleton";
import WordEditForm from "@/components/features/vocabulary/WordEditForm";
import { useUpdateVocabularyWord, useVocabularyWord } from "@/hooks/useVocabulary";
import { editableSense } from "@/lib/vocabulary/personal";
import { cardSenseRef, personalOfCard } from "./ReviewCardView";

export function withEdits(card: ReviewCard, detail: VocabularyWordDetail): ReviewCard {
  const pinned = detail.front_connection_id && detail.places.find((p) => p.id === detail.front_connection_id);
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

export default function CardEditor({
  card,
  onSaved,
  onCancel,
}: {
  card: ReviewCard;
  onSaved(detail: VocabularyWordDetail): void;
  onCancel(): void;
}) {
  const detail = useVocabularyWord(card.word.id);
  const update = useUpdateVocabularyWord();
  if (detail.isPending)
    return (
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">
        Edit card · <span lang={card.word.language}>{card.word.lemma}</span>
      </h2>
      <WordEditForm
        personal={detail.data ?? personalOfCard(card)}
        sense={editableSense(card.entries, cardSenseRef(card))}
        dictionaryGloss={card.gloss ?? card.ai?.gloss ?? null}
        language={card.word.language}
        front={detail.data && { places: detail.data.places, selected: detail.data.front_connection_id }}
        saving={update.isPending}
        onSave={(body) => update.mutate({ wordId: card.word.id, body }, { onSuccess: onSaved })}
        onCancel={onCancel}
      />
    </div>
  );
}
