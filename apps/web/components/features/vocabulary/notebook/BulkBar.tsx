"use client";

import type { NotebookListRef, WordStatus } from "@linguastream/contracts";
import { ChevronDown, X } from "lucide-react";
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useBulkWords, useExportWords } from "@/hooks/useNotebook";
import StatusItems from "./StatusItems";

const words = (n: number) => (n === 1 ? "1 word" : `${n} words`);

export default function BulkBar({
  ids,
  lists,
  current,
  onDone,
  onClear,
}: {
  ids: string[];
  lists: readonly NotebookListRef[];
  current?: NotebookListRef;
  onDone(): void;
  onClear(): void;
}) {
  const bulk = useBulkWords();
  const exporting = useExportWords();
  const [confirming, setConfirming] = useState(false);
  const busy = bulk.isPending || exporting.isPending;
  const run = (action: Parameters<typeof bulk.mutate>[0]["action"], after?: () => void) =>
    bulk.mutate({ ids, action }, { onSuccess: () => (after ?? onDone)() });
  return (
    <div
      role="toolbar"
      aria-label="Actions for selected words"
      className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-foreground/12 bg-popup py-2 pr-2.5 pl-4 text-sm whitespace-nowrap shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur-[18px] max-[560px]:bottom-3 max-[560px]:max-w-[calc(100vw-1.5rem)] max-[560px]:overflow-x-auto"
    >
      <b aria-live="polite">{ids.length} selected</b>
      <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-border" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" disabled={busy}>
            Set status
            <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top">
          <StatusItems onPick={(status: WordStatus) => run({ type: "set_status", status })} />
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" disabled={busy || lists.length === 0} title={lists.length === 0 ? "No lists yet" : undefined}>
            {lists.length === 0 ? "No lists yet" : "Add to list"}
            <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top">
          {lists.map((list) => (
            <DropdownMenuItem key={list.id} onSelect={() => run({ type: "add_to_list", list_id: list.id })}>
              {list.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {current && (
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => run({ type: "remove_from_list", list_id: current.id })}>
          Remove from list
        </Button>
      )}
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => exporting.mutate(ids)}>
        {exporting.isPending ? "Exporting…" : "Export to Anki"}
      </Button>
      <Button variant="ghost" size="sm" disabled={busy} className="text-destructive hover:text-destructive" onClick={() => setConfirming(true)}>
        Delete
      </Button>
      <span aria-hidden="true" className="mx-1.5 h-5 w-px bg-border" />
      <Button variant="ghost" size="icon-sm" aria-label="Clear selection" onClick={onClear}>
        <X aria-hidden="true" />
      </Button>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {words(ids.length)}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their saved places, flashcards and list entries go too. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={bulk.isPending}
              onClick={(event) => {
                event.preventDefault();
                run({ type: "delete" }, () => {
                  setConfirming(false);
                  onDone();
                });
              }}
            >
              {bulk.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
