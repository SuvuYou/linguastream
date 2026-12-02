import { Fragment } from "react";
import { splitToken } from "@/lib/watch/words";

export default function MarkedSentence({
  text,
  marks,
  hidden,
}: {
  text: string;
  marks: readonly string[];
  hidden?: boolean;
}) {
  const words = text.split(/(\s+)/);
  return words.map((token, i) => {
    if (!marks.includes(token)) return <Fragment key={i}>{token}</Fragment>;
    const { before, core, after } = splitToken(token);
    return (
      <Fragment key={i}>
        {before}
        <mark
          className={
            hidden
              ? "rounded-xs bg-raised-2 px-1 text-transparent select-none"
              : "rounded-xs bg-primary px-1 text-primary-foreground"
          }
        >
          {hidden ? core.replace(/./g, "•") : core}
        </mark>
        {after}
      </Fragment>
    );
  });
}
