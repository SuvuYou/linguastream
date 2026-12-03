"use client";

import * as React from "react";
import { CalendarIcon, X } from "lucide-react";
import type { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** A day as `YYYY-MM-DD` in local time, the format the API's date filters use. */
export function toDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromDay(day: string): Date {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, date);
}

const label = (day: string) =>
  fromDay(day).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function rangeLabel(from: string | null, to: string | null): string | null {
  if (from && to) return from === to ? label(from) : `${label(from)} – ${label(to)}`;
  if (from) return `From ${label(from)}`;
  if (to) return `Until ${label(to)}`;
  return null;
}

function DateRangePicker({
  from,
  to,
  onChange,
  placeholder = "Pick dates",
  id,
  className,
}: {
  from: string | null;
  to: string | null;
  onChange(range: { from: string | null; to: string | null }): void;
  placeholder?: string;
  id?: string;
  className?: string;
}) {
  const selected: DateRange | undefined = from || to ? { from: from ? fromDay(from) : undefined, to: to ? fromDay(to) : undefined } : undefined;
  const text = rangeLabel(from, to);
  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id={id}
            variant="outline"
            className={cn("h-[38px] flex-1 justify-start gap-2 bg-inset px-2.5 text-sm font-normal", !text && "text-text-3")}
          >
            <CalendarIcon aria-hidden="true" className="size-4 text-text-3" />
            {text ?? placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-2" align="start">
          <Calendar
            mode="range"
            selected={selected}
            defaultMonth={selected?.from ?? selected?.to}
            onSelect={(range) =>
              onChange({ from: range?.from ? toDay(range.from) : null, to: range?.to ? toDay(range.to) : null })
            }
          />
        </PopoverContent>
      </Popover>
      {text && (
        <Button variant="ghost" size="icon-sm" aria-label="Clear dates" onClick={() => onChange({ from: null, to: null })}>
          <X aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}

export { DateRangePicker };
