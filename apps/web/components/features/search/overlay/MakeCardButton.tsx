import type { SearchClip } from "@linguastream/contracts";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const savedWord = (clip: SearchClip) => clip.word_i !== null && clip.words.some((w) => w.i === clip.word_i && w.saved);

export default function MakeCardButton({
  clip,
  picking,
  saving,
  failed,
  selected,
  onClick,
}: {
  clip: SearchClip;
  picking: boolean;
  saving: boolean;
  failed: boolean;
  selected: boolean;
  onClick(): void;
}) {
  if (savedWord(clip))
    return (
      <span className="flex h-8 items-center gap-1 px-2 text-xs text-text-2">
        <Check aria-hidden="true" className="size-3.5" /> Saved
      </span>
    );
  const direct = clip.word_i !== null;
  return (
    <Button
      size="sm"
      onClick={onClick}
      disabled={direct && saving}
      aria-expanded={direct ? undefined : picking}
      tabIndex={selected ? 0 : -1}
      className={cn(!selected && !saving && "invisible")}
    >
      {direct && saving ? "Saving…" : direct && failed ? "Couldn't save" : "Make card"}
    </Button>
  );
}
