"use client";

import type { WordList } from "@linguastream/contracts";
import { Plus } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useDeleteList, useLists } from "@/hooks/useLists";
import ListCover from "./ListCover";
import ListDialog from "./ListDialog";

type Editing = { list?: WordList } | null;

const words = (n: number) => (n === 1 ? "1 word stays" : `${n} words stay`);

function DeleteListDialog({ list, onClose }: { list: WordList | null; onClose(): void }) {
  const remove = useDeleteList();
  return (
    <AlertDialog open={list !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete the list &quot;{list?.name}&quot;?</AlertDialogTitle>
          <AlertDialogDescription>
            Its {words(list?.words ?? 0)} in your vocabulary.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={remove.isPending}
            onClick={(event) => {
              event.preventDefault();
              if (list) remove.mutate(list, { onSuccess: onClose });
            }}
          >
            {remove.isPending ? "Deleting…" : "Delete list"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function ListsScreen() {
  const lists = useLists();
  const [editing, setEditing] = useState<Editing>(null);
  const [deleting, setDeleting] = useState<WordList | null>(null);
  const items = lists.data?.lists ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <h1 className="mr-auto text-[26px] font-bold">Lists</h1>
        <Button onClick={() => setEditing({})}>
          <Plus aria-hidden="true" /> New list
        </Button>
      </div>

      {lists.isPending ? (
        <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-6">
          {Array.from({ length: 4 }, (_, k) => (
            <Skeleton key={k} className="aspect-[3/4] w-full rounded-[6px_14px_14px_6px]" />
          ))}
        </div>
      ) : lists.isError ? (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-panel px-6 py-10 text-center text-sm text-text-2">
          Couldn&apos;t load your lists.
          <Button size="sm" variant="secondary" onClick={() => void lists.refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <p className="font-semibold">No lists yet</p>
          <p className="text-sm text-text-2">Group words by topic, video or anything you like.</p>
          <Button variant="secondary" size="sm" onClick={() => setEditing({})}>
            <Plus aria-hidden="true" /> New list
          </Button>
        </div>
      ) : (
        <ul aria-label="Your lists" className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-6">
          {items.map((list) => (
            <ListCover key={list.id} list={list} onEdit={() => setEditing({ list })} onDelete={() => setDeleting(list)} />
          ))}
        </ul>
      )}

      <ListDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} list={editing?.list} />
      <DeleteListDialog list={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
