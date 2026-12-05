"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Direction } from "@/lib/review/intervals";

const OPTIONS: [Direction, string][] = [
  ["word", "German → meaning"],
  ["meaning", "Meaning → German"],
];

export default function DirectionToggle({
  value,
  onChange,
}: {
  value: Direction;
  onChange(next: Direction): void;
}) {
  return (
    <ToggleGroup
      type="single"
      className="text-[13px]"
      aria-label="Direction"
      value={value}
      onValueChange={(next) => next && onChange(next as Direction)}
    >
      {OPTIONS.map(([direction, label]) => (
        <ToggleGroupItem key={direction} value={direction}>
          {label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
