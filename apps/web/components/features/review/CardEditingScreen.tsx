"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import CardEditor from "./CardEditor";
import DirectionToggle from "./DirectionToggle";
import { useReviewSessionContext } from "./ReviewSessionContext";

export default function CardEditingScreen() {
  const {
    card,
    direction,
    changeDirection,
    layout,
    list,
    saveEdits,
    stopEditing,
  } = useReviewSessionContext();
  if (!card) return null;

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" onClick={stopEditing}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to review
        </Button>
        <h1 className="mr-auto text-[26px] font-bold">
          Edit card · <span lang={card.word.language}>{card.word.lemma}</span>
        </h1>
        <DirectionToggle value={direction} onChange={changeDirection} />
      </div>
      <CardEditor
        card={card}
        direction={direction}
        layout={layout}
        list={list}
        onSaved={saveEdits}
        onCancel={stopEditing}
      />
    </div>
  );
}
