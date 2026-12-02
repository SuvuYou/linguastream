"use client";

import type { PlacementBand } from "@linguastream/contracts";
import { RadioGroup } from "radix-ui";
import { formatRange, rowState, type RowState } from "@/lib/onboarding/placement";
import { cn } from "@/lib/utils";

const ROW =
  "grid w-full cursor-pointer grid-cols-[112px_minmax(0,1fr)] items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring max-[480px]:grid-cols-1 max-[480px]:gap-1";

const STATE: Record<RowState, string> = {
  known: "border-known/30 bg-known/10",
  chosen: "border-primary bg-primary/14",
  above: "border-border hover:bg-raised",
};

export default function BandPicker({
  bands,
  chosen,
  onChoose,
}: {
  bands: PlacementBand[];
  chosen: number | null;
  onChoose: (rank: number) => void;
}) {
  return (
    <RadioGroup.Root
      aria-label="Your level"
      value={chosen === null ? "" : String(chosen)}
      onValueChange={(value) => onChoose(Number(value))}
      className="flex flex-col gap-1.5"
    >
      <RadioGroup.Item
        value="0"
        className={cn(ROW, chosen === 0 ? STATE.chosen : STATE.above)}
      >
        <span className="text-[13px] text-text-2">Just starting</span>
        <span className="text-sm text-text-2">I don&apos;t know these words yet</span>
      </RadioGroup.Item>
      {bands.map((band) => (
        <RadioGroup.Item
          key={band.to_rank}
          value={String(band.to_rank)}
          aria-label={`${formatRange(band)}: ${band.sample.join(", ")}`}
          className={cn(ROW, STATE[chosen === null ? "above" : rowState(band, chosen)])}
        >
          <span className="font-mono text-xs whitespace-nowrap text-text-3">{formatRange(band)}</span>
          <span lang="de" className="flex min-w-0 flex-wrap gap-x-3 gap-y-1.5 text-sm break-words hyphens-auto">
            {band.sample.map((word) => (
              <span key={word} className="min-w-0">
                {word}
              </span>
            ))}
          </span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
