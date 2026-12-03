"use client";

import type { TranscriptSize } from "@linguastream/contracts";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const SIZES: { value: TranscriptSize; label: string; className: string }[] = [
  { value: "s", label: "Small text", className: "text-[11px]" },
  { value: "m", label: "Medium text", className: "text-[13px]" },
  { value: "l", label: "Large text", className: "text-base" },
];

export default function TranscriptSizeControl({
  value,
  onChange,
}: {
  value: TranscriptSize;
  onChange(size: TranscriptSize): void;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label="Transcript text size"
      className="shrink-0 rounded-[10px]"
      value={value}
      onValueChange={(size) => size && onChange(size as TranscriptSize)}
    >
      {SIZES.map(({ value: size, label, className }) => (
        <ToggleGroupItem key={size} value={size} aria-label={label} className={`h-7 w-[26px] px-0 font-semibold ${className}`}>
          A
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
