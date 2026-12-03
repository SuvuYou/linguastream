import { Trash2 } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteWord } from "@/hooks/useNotebook";

export default function DeleteWord({ wordId, lemma, onDeleted }: { wordId: string; lemma: string; onDeleted(): void }) {
  const [confirming, setConfirming] = useState(false);
  const remove = useDeleteWord();
  return (
    <>
      <Button variant="destructive" className="self-start" onClick={() => setConfirming(true)}>
        <Trash2 aria-hidden="true" className="size-4" />
        Delete from vocabulary
      </Button>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{lemma}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its status goes back to unknown, and its saved places, card and review history are deleted. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                remove.mutate(wordId, {
                  onSuccess: () => {
                    setConfirming(false);
                    onDeleted();
                  },
                });
              }}
            >
              {remove.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
