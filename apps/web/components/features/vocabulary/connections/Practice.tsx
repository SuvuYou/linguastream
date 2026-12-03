import ClipPlayer from "@/components/features/review/ClipPlayer";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { placeKey, type Selected } from "./places";
import Sentence from "./Sentence";

export default function Practice({ places, language, onDone }: { places: Selected[]; language: string; onDone(): void }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const current = places[index]!;
  const last = index === places.length - 1;
  return (
    <section aria-label="Practice" className="flex flex-col gap-3">
      <span className="text-[13px] text-text-3">
        {index + 1} of {places.length} · {current.video.title}
      </span>
      {current.video.youtube_video_id && !current.video.removed ? (
        <ClipPlayer
          key={placeKey(current.video, current.place)}
          clip={{ youtube_video_id: current.video.youtube_video_id, start_ms: current.place.start_ms, end_ms: current.place.end_ms }}
          autoPlay
        />
      ) : (
        <p className="rounded-xl bg-inset p-4 text-sm text-text-3">This clip&apos;s video was removed.</p>
      )}
      <p className="text-base leading-[1.45] font-semibold">
        <Sentence place={current.place} hidden={!shown} lang={language} />
      </p>
      {shown ? (
        <>
          {current.place.translation && <span className="text-sm text-text-2">{current.place.translation}</span>}
          {current.place.meaning?.gloss && <span className="text-sm">Meaning: {current.place.meaning.gloss}</span>}
          <Button
            onClick={() => {
              if (last) onDone();
              else {
                setIndex(index + 1);
                setShown(false);
              }
            }}
          >
            {last ? "Done" : "Next"}
          </Button>
        </>
      ) : (
        <Button onClick={() => setShown(true)}>Show</Button>
      )}
      <Button variant="ghost" size="sm" onClick={onDone}>
        Stop practising
      </Button>
    </section>
  );
}
