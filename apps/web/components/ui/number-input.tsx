"use client";

import { Minus, Plus } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function NumberInput({
  value,
  min,
  max,
  step = 1,
  onValueChange,
  className,
  disabled,
  "aria-label": ariaLabel,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "min" | "max" | "step" | "type"> & {
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange(value: number): void;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);

  const commit = (next: number) => {
    setDraft(null);
    const rounded = clamp(Math.round(next / step) * step, min, max);
    if (rounded !== value) onValueChange(rounded);
  };

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = Number(draft);
    if (draft.trim() === "" || !Number.isFinite(parsed)) setDraft(null);
    else commit(parsed);
  };

  return (
    <span
      data-slot="number-input"
      className={cn("inline-flex items-center gap-0.5 rounded-[10px] bg-inset p-1", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="size-[30px] rounded-lg"
        aria-label={`Decrease ${ariaLabel ?? "value"}`}
        disabled={disabled || value <= min}
        onClick={() => commit(value - step)}
      >
        <Minus />
      </Button>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        role="spinbutton"
        disabled={disabled}
        value={draft ?? String(value)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") commitDraft();
          else if (event.key === "Escape") setDraft(null);
          else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            const base = draft === null ? value : Number(draft) || value;
            commit(base + (event.key === "ArrowUp" ? step : -step));
          }
        }}
        className="h-[30px] w-[42px] rounded-lg bg-raised-2 text-center font-mono text-[13px] tabular-nums outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="size-[30px] rounded-lg"
        aria-label={`Increase ${ariaLabel ?? "value"}`}
        disabled={disabled || value >= max}
        onClick={() => commit(value + step)}
      >
        <Plus />
      </Button>
    </span>
  );
}

export { NumberInput };
