import type { WordConnection } from "@linguastream/contracts";
import { Fragment } from "react";
import { markedPieces } from "@/lib/search/marks";

export default function Sentence({ place, hidden = false, lang }: { place: WordConnection; hidden?: boolean; lang: string }) {
  return (
    <span lang={lang}>
      {markedPieces(place.sentence, place.marks).map((piece, k) =>
        !piece.marked ? (
          <Fragment key={k}>{piece.text}</Fragment>
        ) : hidden ? (
          <mark key={k} aria-label="hidden word" className="rounded-xs bg-raised-2 px-1 text-transparent select-none">
            {piece.text.replace(/./g, "•")}
          </mark>
        ) : (
          <b key={k} className="font-bold text-accent-text">
            {piece.text}
          </b>
        ),
      )}
    </span>
  );
}
