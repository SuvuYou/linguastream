import type { SearchClip } from "@linguastream/contracts";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function WordChips({
  clip,
  saving,
  failed,
  onSave,
}: {
  clip: SearchClip;
  saving: number | null;
  failed: boolean;
  onSave(i: number): void;
}) {
  return (
    <div role="group" aria-label="Pick a word to save" className="mt-1.5 flex flex-wrap gap-1.5">
      {clip.words.map((w) => (
        <Button
          key={w.i}
          variant="outline"
          size="xs"
          lang="de"
          disabled={w.saved || saving !== null}
          aria-label={w.saved ? `${w.text}, saved` : `Save ${w.text}`}
          onClick={() => onSave(w.i)}
          className={cn(
            "h-auto gap-1 rounded-full py-0.5 text-[13px] disabled:opacity-100",
            w.matched && "text-accent-text",
            w.saved && "border-transparent bg-raised-2 text-text-3",
          )}
        >
          {w.saved && <Check aria-hidden="true" className="size-3" />}
          {saving === w.i ? "Saving…" : w.text}
        </Button>
      ))}
      {clip.words.length === 0 && <span className="text-xs text-text-3">No words to save in this line.</span>}
      {failed && <span className="text-xs text-destructive">Couldn&apos;t save</span>}
    </div>
  );
}
