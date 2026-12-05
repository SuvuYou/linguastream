"use client";

import type { CardLayout, ReviewCard } from "@linguastream/contracts";
import type { Direction } from "@/lib/review/intervals";
import { CardBack, CardFront } from "./ReviewCardView";

export default function CardLayoutEditorPreview({
  card,
  direction,
  layout,
}: {
  card: ReviewCard;
  direction: Direction;
  layout: CardLayout;
}) {
  return (
    <section
      aria-label="Preview"
      className="flex flex-col gap-3 rounded-xl border border-border p-4"
    >
      <span className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">
        Preview
      </span>
      <CardFront card={card} direction={direction} layout={layout} still />
      <CardBack card={card} direction={direction} layout={layout} />
    </section>
  );
}
