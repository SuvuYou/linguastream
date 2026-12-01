import type { WordLookup } from "@linguastream/contracts";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function SaveWordButton({
  lookup,
  saving,
  onSave,
  size,
  className,
}: {
  lookup: WordLookup | undefined;
  saving: boolean;
  onSave(): void;
  size?: "lg";
  className?: string;
}) {
  const savedHere = lookup?.saved_here ?? false;
  return (
    <Button
      size={size}
      disabled={!lookup?.lemma || saving || savedHere}
      onClick={onSave}
      className={cn(savedHere && "disabled:opacity-100 bg-raised-2 text-foreground", className)}
    >
      {savedHere ? (
        <>
          <Check className="size-4" aria-hidden="true" /> Saved from this line
        </>
      ) : saving ? (
        "Saving…"
      ) : (
        "Save word"
      )}
    </Button>
  );
}

export function savedPlaces(lookup: WordLookup | undefined): string | null {
  const count = lookup?.connections ?? 0;
  if (count === 0) return null;
  return count === 1 ? "Saved from 1 place" : `Saved from ${count} places`;
}
