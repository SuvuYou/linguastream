import type { SearchClip } from "@linguastream/contracts";
import { Fragment } from "react";
import { markedPieces } from "@/lib/search/marks";

export default function Marked({ text, marks, lang }: { text: string; marks: SearchClip["marks"]; lang?: string }) {
  return (
    <span lang={lang}>
      {markedPieces(text, marks).map((piece, k) =>
        piece.marked ? (
          <mark key={k} className="rounded-xs bg-[var(--a35)] px-0.5 text-foreground">
            {piece.text}
          </mark>
        ) : (
          <Fragment key={k}>{piece.text}</Fragment>
        ),
      )}
    </span>
  );
}
