"use client";

import type { CardLayout, CardSection, ReviewCard, WordList } from "@linguastream/contracts";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useSaveCardLayout } from "@/hooks/useLists";
import type { Direction } from "@/lib/review/intervals";
import { CARD_SECTION_LABELS, moveSection, toggleSection } from "@/lib/review/layout";
import { cn } from "@/lib/utils";
import { CardBack, CardFront } from "./ReviewCardView";

export default function CardLayoutEditor({
  card,
  direction,
  layout,
  list,
}: {
  card: ReviewCard;
  direction: Direction;
  layout: CardLayout;
  list: WordList | undefined;
}) {
  const save = useSaveCardLayout(list?.id);
  const [dragged, setDragged] = useState<CardSection | null>(null);
  const last = layout.length - 1;

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="card-layout-title" className="flex flex-col gap-2 rounded-xl bg-raised p-4">
        <h3 id="card-layout-title" className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
          Card layout
        </h3>
        <p className="text-[13px] text-text-3">Drag or use the arrows to reorder. Hidden sections keep their place.</p>
        <ol aria-label="Card sections" className="flex flex-col gap-1">
          {layout.map(({ section, shown }, index) => {
            const label = CARD_SECTION_LABELS[section];
            return (
              <li
                key={section}
                draggable
                onDragStart={(event) => {
                  setDragged(section);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(event) => dragged && event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragged) save(moveSection(layout, dragged, index));
                  setDragged(null);
                }}
                onDragEnd={() => setDragged(null)}
                className={cn(
                  "flex items-center gap-2 rounded-lg bg-panel px-2 py-1.5",
                  !shown && "text-text-3",
                  dragged === section && "opacity-50",
                )}
              >
                <GripVertical aria-hidden="true" className="size-4 shrink-0 cursor-grab text-text-3" />
                <span className="flex-1 text-sm">{label}</span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${label} up`}
                  disabled={index === 0}
                  onClick={() => save(moveSection(layout, section, index - 1))}
                >
                  <ChevronUp className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${label} down`}
                  disabled={index === last}
                  onClick={() => save(moveSection(layout, section, index + 1))}
                >
                  <ChevronDown className="size-3.5" />
                </Button>
                <Switch aria-label={`Show ${label}`} checked={shown} onCheckedChange={(on) => save(toggleSection(layout, section, on))} />
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-text-3">
          <span className="flex-1">
            {list ? (
              <>
                Applies to every card in <b className="text-text-2">{list.name}</b>
                {list.card_layout === null && " (your default layout)"}.
              </>
            ) : (
              "Your default: applies to cards outside a list."
            )}
          </span>
          {list && list.card_layout !== null && (
            <Button variant="ghost" size="sm" onClick={() => save(null)}>
              Use the default layout
            </Button>
          )}
        </div>
      </section>
      <section aria-label="Preview" className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <span className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">Preview</span>
        <CardFront card={card} direction={direction} layout={layout} still />
        <CardBack card={card} direction={direction} layout={layout} />
      </section>
    </div>
  );
}
