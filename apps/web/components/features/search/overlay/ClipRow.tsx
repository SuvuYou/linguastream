import type { SearchClip } from "@linguastream/contracts";
import ClipPlayer from "@/components/features/review/ClipPlayer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/watch/lines";
import ClipThumb from "./ClipThumb";
import MakeCardButton from "./MakeCardButton";
import Marked from "./Marked";
import WordChips from "./WordChips";

export default function ClipRow({
  clip,
  id,
  selected,
  previewing,
  picking,
  saving,
  failed,
  onHover,
  onOpen,
  onPreview,
  onMakeCard,
  onSave,
}: {
  clip: SearchClip;
  id: string;
  selected: boolean;
  previewing: boolean;
  picking: boolean;
  saving: number | null;
  failed: boolean;
  onHover(): void;
  onOpen(): void;
  onPreview(): void;
  onMakeCard(): void;
  onSave(i: number): void;
}) {
  const translationMatch = clip.match === "translation";
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      onPointerMove={onHover}
      className={cn("grid grid-cols-[96px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5", selected && "bg-[var(--a10)]")}
    >
      <ClipThumb clip={clip} onPreview={onPreview} />
      <div className="flex min-w-0 flex-col gap-0.5 text-sm leading-[1.45]">
        <Marked text={clip.text} marks={translationMatch ? [] : clip.marks} lang="de" />
        {clip.translation && (
          <span className="text-[13px] text-text-2">
            <Marked text={clip.translation} marks={translationMatch ? clip.marks : []} />
          </span>
        )}
        <span className="truncate text-xs text-text-3">
          {clip.video_title} · <span className="font-mono">{formatTime(clip.start_ms)}</span>
        </span>
        {picking && <WordChips clip={clip} saving={saving} failed={failed} onSave={onSave} />}
        {previewing && (
          <div className="mt-2 w-full max-w-[360px]">
            <ClipPlayer clip={clip} autoPlay />
          </div>
        )}
      </div>
      <span className="flex items-center gap-2">
        <Button size="sm" variant="secondary" onClick={onOpen} tabIndex={selected ? 0 : -1} className={cn(!selected && "invisible")}>
          Open
        </Button>
        <MakeCardButton clip={clip} picking={picking} saving={saving !== null} failed={failed} selected={selected} onClick={onMakeCard} />
      </span>
    </div>
  );
}
