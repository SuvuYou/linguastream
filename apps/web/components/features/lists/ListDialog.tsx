"use client";

import {
  LIST_COLOURS,
  LIST_DESCRIPTION_MAX,
  LIST_NAME_MAX,
  LIST_SYMBOLS,
  ListIcon,
  type WordList,
} from "@linguastream/contracts";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useCreateList, useUpdateList } from "@/hooks/useLists";

const COLOUR_NAMES: Record<(typeof LIST_COLOURS)[number], string> = {
  "#83BAE7": "Blue",
  "#FFB4A3": "Coral",
  "#9EE6B8": "Mint",
  "#FFE08A": "Yellow",
  "#C4B5FD": "Lavender",
  "#F2B880": "Orange",
};

const LETTER = "letter";

const firstLetter = (name: string) => [...name.trim()][0]?.toLocaleUpperCase("de") ?? "";

function letterIcon(name: string) {
  const letter = firstLetter(name);
  return ListIcon.safeParse(letter).success ? letter : undefined;
}

const isSymbol = (icon: string) => (LIST_SYMBOLS as readonly string[]).includes(icon);

function ListForm({ list, onDone }: { list?: WordList; onDone(): void }) {
  const create = useCreateList();
  const update = useUpdateList();
  const [name, setName] = useState(list?.name ?? "");
  const [description, setDescription] = useState(list?.description ?? "");
  const [color, setColor] = useState<(typeof LIST_COLOURS)[number]>(list?.color ?? LIST_COLOURS[0]);
  const [icon, setIcon] = useState(list && isSymbol(list.icon) ? list.icon : LETTER);
  const saving = create.isPending || update.isPending;
  const error = (create.error ?? update.error)?.message;
  const chosenIcon = icon === LETTER ? letterIcon(name) : icon;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || saving) return;
    const text = description.trim();
    if (list)
      update.mutate(
        { listId: list.id, change: { name, description: text || null, color, icon: chosenIcon } },
        { onSuccess: onDone },
      );
    else create.mutate({ name, description: text || undefined, color, icon: chosenIcon }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="list-name">Name</Label>
        <Input id="list-name" value={name} maxLength={LIST_NAME_MAX} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="list-description">Description</Label>
        <Textarea
          id="list-description"
          value={description}
          maxLength={LIST_DESCRIPTION_MAX}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Icon and colour</span>
        <ToggleGroup
          type="single"
          variant="option"
          aria-label="Colour"
          value={color}
          onValueChange={(next) => next && setColor(next as typeof color)}
          className="flex-wrap gap-1.5"
        >
          {LIST_COLOURS.map((colour) => (
            <ToggleGroupItem
              key={colour}
              value={colour}
              aria-label={COLOUR_NAMES[colour]}
              style={{ background: colour }}
              className="size-[30px] min-h-0 flex-none rounded-md border-2 border-transparent p-0 hover:border-foreground/40 data-[state=on]:border-foreground data-[state=on]:bg-[unset]"
            />
          ))}
        </ToggleGroup>
        <ToggleGroup
          type="single"
          variant="option"
          aria-label="Icon"
          value={icon}
          onValueChange={(next) => next && setIcon(next)}
          className="gap-1.5"
        >
          <ToggleGroupItem value={LETTER} aria-label="First letter of the name" className="size-9 min-h-0 flex-none p-0 text-base">
            {firstLetter(name) || "A"}
          </ToggleGroupItem>
          {LIST_SYMBOLS.map((symbol) => (
            <ToggleGroupItem key={symbol} value={symbol} className="size-9 min-h-0 flex-none p-0 text-base">
              {symbol}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!name.trim() || saving}>
          {list ? (saving ? "Saving…" : "Save") : saving ? "Creating…" : "Create list"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function ListDialog({
  open,
  onOpenChange,
  list,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  list?: WordList;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{list ? "Edit list" : "New list"}</DialogTitle>
          <DialogDescription className="sr-only">
            {list ? "Change the list's name, description, icon and colour." : "Name the list and pick an icon and colour."}
          </DialogDescription>
        </DialogHeader>
        {open && <ListForm key={list?.id ?? "new"} list={list} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
