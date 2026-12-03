import ClipPlayer from "@/components/features/review/ClipPlayer";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/watch/lines";
import { placeKey, type Selected } from "./places";
import Sentence from "./Sentence";

export default function Preview({
  selected,
  autoPlay,
  meanings,
  practiseCount,
  language,
  onPractise,
}: {
  selected: Selected | null;
  autoPlay: boolean;
  meanings: [string, number][];
  practiseCount: number;
  language: string;
  onPractise(): void;
}) {
  return (
    <>
      {selected && (
        <>
          <span className="text-[13px] text-text-3">
            {selected.video.title} · {formatTime(selected.place.start_ms)}–{formatTime(selected.place.end_ms)}
          </span>
          {selected.video.youtube_video_id && !selected.video.removed ? (
            <ClipPlayer
              key={placeKey(selected.video, selected.place)}
              clip={{ youtube_video_id: selected.video.youtube_video_id, start_ms: selected.place.start_ms, end_ms: selected.place.end_ms }}
              autoPlay={autoPlay}
            />
          ) : (
            <p className="rounded-xl bg-inset p-4 text-sm text-text-3">This clip&apos;s video was removed.</p>
          )}
          <p className="text-base leading-[1.45] font-semibold">
            <Sentence place={selected.place} lang={language} />
          </p>
          {selected.place.translation && <span className="text-sm text-text-2">{selected.place.translation}</span>}
        </>
      )}
      {meanings.length > 0 && (
        <div className="flex flex-col gap-1 rounded-xl bg-raised px-3 py-2.5">
          <b className="text-[13px]">Meanings across your clips</b>
          <span className="text-[13px] text-text-2">{meanings.map(([gloss, n]) => `${gloss} ×${n}`).join(" · ")}</span>
        </div>
      )}
      <Button disabled={practiseCount === 0} onClick={onPractise}>
        {practiseCount === 1 ? "Practise this connection" : `Practise these ${practiseCount} connections`}
      </Button>
    </>
  );
}
