import type { NotebookPage } from "@linguastream/contracts";
import { Eye, EyeOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { rangeLabel } from "@/components/ui/date-range-picker";
import { Toggle } from "@/components/ui/toggle";
import {
  GENDER_FILTER_LABELS,
  grammarPatch,
  POS_FILTER_LABELS,
  VERB_FILTER_LABELS,
  type NotebookFilters,
} from "@/lib/vocabulary/notebook";
import { useNotebookPrefs } from "@/lib/vocabulary/notebook-store";
import FiltersPopover from "./FiltersPopover";
import VideoThumb from "./VideoThumb";

function Chip({
  label,
  onRemove,
  children,
}: {
  label: string;
  onRemove(): void;
  children?: React.ReactNode;
}) {
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={onRemove}
      aria-label={`Remove filter: ${label}`}
      className="max-w-72 rounded-full bg-tab-on text-accent-text hover:bg-tab-on/80"
    >
      {children}
      <span className="truncate">{label}</span>
      <X aria-hidden="true" className="size-3.5" />
    </Button>
  );
}

export default function FilterBar({
  filters,
  video,
  onChange,
}: {
  filters: NotebookFilters;
  video: NotebookPage["video"] | undefined;
  onChange(patch: Partial<NotebookFilters>): void;
}) {
  const { hideMeanings, setHideMeanings } = useNotebookPrefs();
  const dates = rangeLabel(filters.from, filters.to);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FiltersPopover
        filters={filters}
        video={video ?? null}
        onChange={onChange}
      />
      {filters.video && (
        <Chip
          label={video?.title ?? "One video"}
          onRemove={() => onChange({ video: null })}
        >
          {video && (
            <VideoThumb
              id={video.id}
              youtubeVideoId={video.youtube_video_id}
              className="-ml-1 h-5"
            />
          )}
        </Chip>
      )}
      {filters.saved && (
        <Chip
          label={filters.saved === "yes" ? "Saved" : "Not saved"}
          onRemove={() => onChange({ saved: null })}
        />
      )}
      {dates && (
        <Chip
          label={dates}
          onRemove={() => onChange({ from: null, to: null })}
        />
      )}
      {filters.pos && (
        <Chip label={POS_FILTER_LABELS[filters.pos]} onRemove={() => onChange(grammarPatch(filters, { pos: null }))} />
      )}
      {filters.gender && (
        <Chip label={GENDER_FILTER_LABELS[filters.gender]} onRemove={() => onChange(grammarPatch(filters, { gender: null }))} />
      )}
      {filters.verb && (
        <Chip label={VERB_FILTER_LABELS[filters.verb]} onRemove={() => onChange(grammarPatch(filters, { verb: null }))} />
      )}

      <Toggle
        pressed={hideMeanings}
        onPressedChange={setHideMeanings}
        className="ml-auto"
      >
        {hideMeanings ? (
          <EyeOff aria-hidden="true" className="size-4" />
        ) : (
          <Eye aria-hidden="true" className="size-4" />
        )}
        Hide meanings
      </Toggle>
    </div>
  );
}
