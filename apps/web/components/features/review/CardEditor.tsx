"use client";

import type {
  CardLayout,
  ReviewCard,
  VocabularyWordDetail,
  WordList,
} from "@linguastream/contracts";
import { Skeleton } from "@/components/ui/skeleton";
import WordEditForm from "@/components/features/vocabulary/WordEditForm";
import {
  useUpdateVocabularyWord,
  useVocabularyWord,
} from "@/hooks/useVocabulary";
import type { Direction } from "@/lib/review/intervals";
import { editableSense } from "@/lib/vocabulary/personal";
import CardLayoutEditor from "./CardLayoutEditor";
import CardLayoutEditorPreview from "./CardLayoutEditorPreview";
import { cardSenseRef, personalOfCard } from "./ReviewCardView";

export default function CardEditor({
  card,
  direction,
  layout,
  list,
  onSaved,
  onCancel,
}: {
  card: ReviewCard;
  direction: Direction;
  layout: CardLayout;
  list: WordList | undefined;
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
    <div className="flex flex-wrap items-start gap-4">
      <div className="flex min-w-0 flex-[999_1_380px] flex-col gap-4">
        <div className="rounded-xl bg-panel p-4">
          <WordEditForm
            personal={detail.data ?? personalOfCard(card)}
            sense={editableSense(card.entries, cardSenseRef(card))}
            dictionaryGloss={card.gloss ?? card.ai?.gloss ?? null}
            language={card.word.language}
            front={
              detail.data && {
                places: detail.data.places,
                selected: detail.data.front_connection_id,
              }
            }
            saving={update.isPending}
            onSave={(body) =>
              update.mutate(
                { wordId: card.word.id, body },
                { onSuccess: onSaved },
              )
            }
            onCancel={onCancel}
          />
        </div>
        <CardLayoutEditorPreview
          card={card}
          direction={direction}
          layout={layout}
        />
      </div>
      <div className="min-w-0 flex-[1_1_360px]">
        <CardLayoutEditor layout={layout} list={list} />
      </div>
    </div>
  );
}
