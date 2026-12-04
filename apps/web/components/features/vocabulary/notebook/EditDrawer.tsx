import type { NotebookWord, WordStatus } from "@linguastream/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import WordEditForm from "@/components/features/vocabulary/WordEditForm";
import StatusPicker from "@/components/features/watch/StatusPicker";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { NOTEBOOK_KEY, useSetStatus } from "@/hooks/useNotebook";
import { useUpdateVocabularyWord, useVocabularyWord } from "@/hooks/useVocabulary";
import DeleteWord from "./DeleteWord";

function Lists({ word }: { word: NotebookWord }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] text-text-2">Lists</span>
      {word.lists.length > 0 ? (
        <span className="flex flex-wrap gap-1.5">
          {word.lists.map((list) => (
            <Badge key={list.id} variant="secondary">
              {list.name}
            </Badge>
          ))}
        </span>
      ) : (
        <span className="text-sm text-text-3">Not in a list yet.</span>
      )}
    </div>
  );
}

function DrawerBody({ word, onClose }: { word: NotebookWord; onClose(): void }) {
  const detail = useVocabularyWord(word.word_id);
  const update = useUpdateVocabularyWord();
  const setStatus = useSetStatus();
  const queryClient = useQueryClient();
  const [status, setLocalStatus] = useState<WordStatus | null>(null);
  return (
    <>
      <SheetHeader className="p-0">
        <SheetTitle className="flex items-baseline gap-2 text-xl">
          <span lang="de">{word.lemma}</span>
          {word.pos && <span className="rounded-sm bg-foreground/8 px-1.5 py-0.5 text-[11px] font-normal text-text-2">{word.pos}</span>}
        </SheetTitle>
        <SheetDescription>Edit the word&apos;s status, your translation and your note.</SheetDescription>
      </SheetHeader>
      <StatusPicker
        value={status ?? word.status}
        disabled={setStatus.isPending}
        onChange={(next) => {
          setLocalStatus(next);
          setStatus.mutate(
            { language: detail.data?.language ?? "de", lemma: word.lemma, status: next },
            { onError: () => setLocalStatus(null) },
          );
        }}
      />
      {detail.isPending ? (
        <div className="flex flex-col gap-3" aria-hidden="true">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : detail.data ? (
        <WordEditForm
          personal={detail.data}
          sense={null}
          dictionaryGloss={word.gloss_own ? null : word.gloss}
          language={detail.data.language}
          front={{ places: detail.data.places, selected: detail.data.front_connection_id }}
          saving={update.isPending}
          onSave={(body) =>
            update.mutate(
              { wordId: word.word_id, body },
              {
                onSuccess: () => {
                  void queryClient.invalidateQueries({ queryKey: [NOTEBOOK_KEY] });
                  onClose();
                },
              },
            )
          }
          onCancel={onClose}
        />
      ) : (
        <p role="alert" className="text-sm text-text-2">
          Couldn&apos;t load this word.
        </p>
      )}
      <Lists word={word} />
      <DeleteWord wordId={word.word_id} lemma={word.lemma} onDeleted={onClose} />
    </>
  );
}

export default function EditDrawer({ word, onClose }: { word: NotebookWord | null; onClose(): void }) {
  return (
    <Sheet open={word !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-5 overflow-y-auto p-5 sm:max-w-md">
        {word && <DrawerBody key={word.word_id} word={word} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}
