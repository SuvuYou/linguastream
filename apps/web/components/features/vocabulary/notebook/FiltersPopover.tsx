import type { GrammarGender, GrammarPos, NotebookPage, VerbFeature } from "@linguastream/contracts";
import { ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  GENDER_FILTER_LABELS,
  grammarPatch,
  VERB_FILTER_LABELS,
  type NotebookFilters,
} from "@/lib/vocabulary/notebook";
import VideoPicker from "./VideoPicker";

const SAVED: ["any" | "yes" | "no", string][] = [
  ["any", "Any"],
  ["yes", "Saved"],
  ["no", "Not saved"],
];

const ANY = "any";

const POS_OPTIONS: [GrammarPos, string][] = [
  ["noun", "Noun"],
  ["verb", "Verb"],
  ["adj", "Adjective"],
  ["adv", "Adverb"],
  ["other", "Other"],
];

const VERB_OPTIONS: [VerbFeature, string][] = [
  ["separable", "Separable"],
  ["reflexive", "Reflexive"],
  ["sein", VERB_FILTER_LABELS.sein],
];

function GrammarSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: [T, string][];
  onChange(value: T | null): void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-text-2">{label}</span>
      <Select value={value ?? ANY} onValueChange={(next) => onChange(next === ANY ? null : (next as T))}>
        <SelectTrigger aria-label={label} size="sm" className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any</SelectItem>
          {options.map(([option, text]) => (
            <SelectItem key={option} value={option}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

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
        <div role="group" aria-labelledby="notebook-grammar" className="flex flex-col gap-2">
          <span id="notebook-grammar" className="text-[13px] font-semibold">
            Grammar
          </span>
          <GrammarSelect
            label="Part of speech"
            value={filters.pos}
            options={POS_OPTIONS}
            onChange={(pos) => onChange(grammarPatch(filters, { pos }))}
          />
          <GrammarSelect
            label="Gender"
            value={filters.gender}
            options={Object.entries(GENDER_FILTER_LABELS) as [GrammarGender, string][]}
            onChange={(gender) => onChange(grammarPatch(filters, { gender }))}
          />
          <GrammarSelect
            label="Verb"
            value={filters.verb}
            options={VERB_OPTIONS}
            onChange={(verb) => onChange(grammarPatch(filters, { verb }))}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
