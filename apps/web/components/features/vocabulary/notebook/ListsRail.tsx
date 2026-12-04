"use client";

import type { NotebookPage } from "@linguastream/contracts";
import { Plus } from "lucide-react";
import { useState } from "react";
import ListDialog from "@/components/features/lists/ListDialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const RAIL_ITEM =
  "h-9 justify-start gap-2.5 rounded-md px-2.5 text-sm text-text-2 hover:bg-raised hover:text-foreground aria-[current=page]:bg-tab-on aria-[current=page]:font-semibold aria-[current=page]:text-accent-text";

function Count({ n }: { n: number | undefined }) {
  return <span className="ml-auto font-mono text-xs font-normal text-text-3">{n ?? ""}</span>;
}

export default function ListsRail({
  data,
  current,
  onPick,
}: {
  data: NotebookPage | undefined;
  current: string | null;
  onPick(list: string | null): void;
}) {
  const [creating, setCreating] = useState(false);
  return (
    <nav
      aria-label="Lists"
      className="flex w-56 shrink-0 flex-col gap-0.5 max-[900px]:w-full max-[900px]:flex-row max-[900px]:flex-wrap"
    >
      <Button variant="ghost" aria-current={current === null ? "page" : undefined} onClick={() => onPick(null)} className={RAIL_ITEM}>
        All words
        <Count n={data?.vocabulary_total} />
      </Button>
      {data && data.lists.length > 0 && (
        <span className="px-2.5 pt-3 pb-1 text-[11px] font-semibold tracking-wide text-text-3 max-[900px]:hidden">LISTS</span>
      )}
      {data?.lists.map((list) => (
        <Button
          key={list.id}
          variant="ghost"
          aria-current={current === list.id ? "page" : undefined}
          onClick={() => onPick(list.id)}
          className={cn(RAIL_ITEM)}
        >
          <span
            aria-hidden="true"
            style={{ background: list.color ?? "var(--raised-2)" }}
            className="flex size-5 items-center justify-center rounded-xs text-[11px] font-bold text-black/70"
          >
            {list.icon ?? list.name.charAt(0)}
          </span>
          <span className="truncate">{list.name}</span>
          <Count n={list.count} />
        </Button>
      ))}
      <Button variant="ghost" onClick={() => setCreating(true)} className={cn(RAIL_ITEM, "text-accent-text")}>
        <Plus aria-hidden="true" className="size-4" />
        New list
      </Button>
      <ListDialog open={creating} onOpenChange={setCreating} />
    </nav>
  );
}
