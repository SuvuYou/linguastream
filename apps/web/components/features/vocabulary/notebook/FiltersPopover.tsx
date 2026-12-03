import type { NotebookPage } from "@linguastream/contracts";
import { ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { NotebookFilters } from "@/lib/vocabulary/notebook";
import VideoPicker from "./VideoPicker";

const SAVED: ["any" | "yes" | "no", string][] = [
  ["any", "Any"],
  ["yes", "Saved"],
  ["no", "Not saved"],
];

export default function FiltersPopover({
  filters,
  video,
  onChange,
}: {
  filters: NotebookFilters;
  video: NotebookPage["video"];
  onChange(patch: Partial<NotebookFilters>): void;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="rounded-full">
          <ListFilter aria-hidden="true" className="size-3.5" />
          Filters
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Filters" className="w-80">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="notebook-video">Saved from video</Label>
          <VideoPicker
            id="notebook-video"
            value={filters.video && video ? video : null}
            onChange={(picked) => onChange({ video: picked?.id ?? null })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] text-text-2">Saved places</span>
          <ToggleGroup
            type="single"
            aria-label="Saved places"
            className="w-full text-[13px]"
            value={filters.saved ?? "any"}
            onValueChange={(value) => value && onChange({ saved: value === "any" ? null : (value as "yes" | "no") })}
          >
            {SAVED.map(([value, label]) => (
              <ToggleGroupItem key={value} value={value} className="flex-1">
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="notebook-dates">Added between</Label>
          <DateRangePicker id="notebook-dates" from={filters.from} to={filters.to} onChange={onChange} placeholder="Any time" />
        </div>
      </PopoverContent>
    </Popover>
  );
}
